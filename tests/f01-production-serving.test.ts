import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SERVER_ENTRY = path.join(PROJECT_ROOT, 'dist', 'server.js');
const STARTUP_TIMEOUT_MS = 20_000;
const REQUEST_TIMEOUT_MS = 5_000;
const SHUTDOWN_TIMEOUT_MS = 5_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getAvailablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close();
        reject(new Error('Could not allocate an ephemeral TCP port'));
        return;
      }
      const { port } = address;
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve(port);
        }
      });
    });
  });
}

async function waitForExit(exitPromise: Promise<void>, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      exitPromise.then(() => true),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function stopChild(child: ChildProcess, exited: Promise<void>): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) {
    await waitForExit(exited, SHUTDOWN_TIMEOUT_MS);
    return;
  }

  child.kill('SIGTERM');
  if (await waitForExit(exited, SHUTDOWN_TIMEOUT_MS)) {
    return;
  }

  child.kill('SIGKILL');
  if (await waitForExit(exited, SHUTDOWN_TIMEOUT_MS)) {
    return;
  }

  throw new Error('Timed out waiting for the built server process to terminate');
}

test('production APP_ENV serves SPA HTML when NODE_ENV is unset', { timeout: 45_000 }, async () => {
  assert.ok(existsSync(SERVER_ENTRY), 'dist/server.js is required; run npm run build before npm test');

  const port = await getAvailablePort();
  const childEnv: NodeJS.ProcessEnv = {
    ...process.env,
    APP_ENV: 'production',
    PORT: String(port),
  };
  delete childEnv.NODE_ENV;

  const child = spawn(process.execPath, [SERVER_ENTRY], {
    cwd: PROJECT_ROOT,
    env: childEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';
  let childError: Error | undefined;

  child.stdout?.on('data', (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    stderr += chunk.toString();
  });
  child.on('error', (error) => {
    childError = error;
  });

  const exited = new Promise<void>((resolve) => {
    child.once('exit', () => resolve());
    child.once('error', () => resolve());
  });

  const diagnostics = () => `stdout:\n${stdout}\nstderr:\n${stderr}`;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    let ready = false;
    const startupDeadline = Date.now() + STARTUP_TIMEOUT_MS;

    while (Date.now() < startupDeadline) {
      if (childError) {
        throw new Error(`Failed to start built server: ${childError.message}\n${diagnostics()}`);
      }
      if (child.exitCode !== null || child.signalCode !== null) {
        throw new Error(
          `Built server exited before becoming ready (code=${child.exitCode}, signal=${child.signalCode})\n${diagnostics()}`
        );
      }

      try {
        const healthResponse = await fetch(`${baseUrl}/api/health/live`, {
          signal: AbortSignal.timeout(1_000),
        });
        await healthResponse.body?.cancel();
        if (healthResponse.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // Server is not accepting connections yet.
      }

      await delay(100);
    }

    if (!ready) {
      throw new Error(`Built server did not become ready within ${STARTUP_TIMEOUT_MS}ms\n${diagnostics()}`);
    }

    const configResponse = await fetch(`${baseUrl}/api/config`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    assert.equal(configResponse.status, 200, 'GET /api/config should return HTTP 200');
    const configBody = (await configResponse.json()) as { env?: unknown };
    assert.equal(configBody.env, 'production', 'GET /api/config should report APP_ENV=production');

    const sourceResponse = await fetch(`${baseUrl}/src/main.tsx`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const sourceBody = await sourceResponse.text();
    const contentType = sourceResponse.headers.get('content-type') ?? '';

    assert.equal(sourceResponse.status, 200, 'Production SPA fallback should return HTML with HTTP 200');
    assert.match(contentType, /^text\/html\b/i, 'GET /src/main.tsx should return text/html');
    assert.ok(/<!doctype html>/i.test(sourceBody), 'SPA fallback response should contain an HTML document');
    assert.match(sourceBody, /<html[\s>]/i, 'SPA fallback response should include an html element');
    assert.match(sourceBody, /<div id="root">\s*<\/div>/i, 'SPA fallback response should include the SPA root element');
    assert.doesNotMatch(sourceBody, /^\s*(?:import|export)\s/m, 'Response should not be Vite-transformed JavaScript');
  } finally {
    await stopChild(child, exited);
  }
});
