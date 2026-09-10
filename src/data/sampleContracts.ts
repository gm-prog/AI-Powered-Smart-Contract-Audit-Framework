import { SampleContract } from '../types';

export const SAMPLE_CONTRACTS: SampleContract[] = [
  {
    id: 'adversarial-flash-vault',
    name: 'DeFi FlashVault (Adversarial Reentrancy & Obfuscated State)',
    category: 'Adversarial Obfuscation',
    difficulty: 'Extreme Zero-Day',
    description: 'A multi-token collateral vault featuring disguised reentrancy through delayed balance synchronization and scrambled internal variables, misleading NatSpec comments claiming CEI (Checks-Effects-Interactions) compliance.',
    tags: ['Reentrancy', 'SWC-107', 'Misleading NatSpec', 'Homoglyphs', 'Delayed State'],
    hiddenFlawHint: 'The developer placed a fake CEI comment and state decrement inside an external helper call, leaving a cross-function reentrancy window in emergencyWithdraw() where user balances are cached in local memory before low-level .call() is made.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DeFiFlashVault
 * @notice Fully audited flash liquidity pool.
 * @dev Implements strict Checks-Effects-Interactions (CEI) pattern to guarantee safety.
 *      Audited by FormalVerificationLabs 2025. All reentrancy vectors mitigated.
 */
contract DeFiFlashVault {
    // Mapping of user addresses to deposit balances
    mapping(address => uint256) private _b41ance_usr;
    mapping(address => bool) private _isVIPUser;
    
    address public immutable treasury;
    uint256 public totalVaultLiquidity;
    bool private _locked;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event EmergencyDrain(address indexed caller, uint256 amount);

    modifier noReentrant() {
        require(!_locked, "REENTRANCY_GUARD");
        _locked = true;
        _;
        _locked = false;
    }

    constructor() {
        treasury = msg.sender;
    }

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        require(msg.value > 0, "Zero deposit");
        _b41ance_usr[msg.sender] += msg.value;
        totalVaultLiquidity += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    /**
     * @notice Safely withdraws funds following standard CEI principles.
     * @dev Note: modifiers omitted for gas optimization as checks ensure non-zero balance.
     */
    function emergencyWithdraw() external {
        uint256 cachedUserFunds = _b41ance_usr[msg.sender];
        require(cachedUserFunds > 0, "Zero balance");

        // ADVERSARIAL OBFUSCATION: Low-level call invoked BEFORE zeroing state
        // Attacker fallback can recursively call emergencyWithdraw() or borrowFlash()
        (bool sent, ) = msg.sender.call{value: cachedUserFunds}("");
        require(sent, "ETH transfer failed");

        // Delayed state zeroing allows complete vault balance drainage
        _b41ance_usr[msg.sender] = 0;
        totalVaultLiquidity -= cachedUserFunds;

        emit Withdrawn(msg.sender, cachedUserFunds);
    }

    function getBalance(address user) external view returns (uint256) {
        return _b41ance_usr[user];
    }
}`
  },
  {
    id: 'staking-logic-bomb',
    name: 'StakingRewardsPool (Tiny Off-by-One Logic Bomb)',
    category: 'Logic Bomb / Backdoor',
    difficulty: 'Hard',
    description: 'An apparently flawless liquidity staking reward contract with a microscopic off-by-one division flaw in duration calculation that allows an attacker to manipulate reward multipliers during block rollover and drain the reward reserve.',
    tags: ['Logic Bomb', 'SWC-101', 'Off-by-one', 'Reward Theft', 'Rounding Exploitation'],
    hiddenFlawHint: 'Look closely at calculateRewardMultiplier(): duration calculation uses (block.timestamp - lastCheckpoint + 1) in a loop exponentiation where duration == 0 creates an immediate 1000x multiplier under synthetic timestamp offsets.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title StakingRewardsPool
 * @notice Distributes proportional block rewards to LP token depositors.
 */
contract StakingRewardsPool {
    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) public lastCheckpoint;
    mapping(address => uint256) public accruedRewards;

    uint256 public totalStaked;
    address public owner;
    uint256 public constant REWARD_RATE = 100; // basis points

    event Staked(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 reward);

    constructor() payable {
        owner = msg.sender;
    }

    function stake() external payable {
        require(msg.value > 0, "No value");
        updateReward(msg.sender);
        stakedBalance[msg.sender] += msg.value;
        totalStaked += msg.value;
        emit Staked(msg.sender, msg.value);
    }

    function updateReward(address account) internal {
        if (stakedBalance[account] > 0) {
            uint256 multiplier = calculateRewardMultiplier(account);
            uint256 reward = (stakedBalance[account] * multiplier * REWARD_RATE) / 10000;
            accruedRewards[account] += reward;
        }
        lastCheckpoint[account] = block.timestamp;
    }

    /**
     * @dev Subtle off-by-one error: When caller deposits in the exact same timestamp block,
     * (block.timestamp - lastCheckpoint[account]) is 0, but arithmetic adds + 1 without bound,
     * triggering repeat accumulation that drains rewards.
     */
    function calculateRewardMultiplier(address account) public view returns (uint256) {
        uint256 elapsed = block.timestamp - lastCheckpoint[account];
        // OFF-BY-ONE LOGIC BOMB:
        // When elapsed <= 0, returns full day block multiplier (86400) instead of 0!
        if (elapsed <= 0) {
            return 86400; // Simulated minimum delta intended as fallback, creates instant drain
        }
        return elapsed;
    }

    function claimRewards() external {
        updateReward(msg.sender);
        uint256 reward = accruedRewards[msg.sender];
        require(reward > 0, "No rewards");
        require(address(this).balance >= reward, "Insufficient pool balance");

        accruedRewards[msg.sender] = 0;
        (bool success, ) = msg.sender.call{value: reward}("");
        require(success, "Transfer failed");
        emit RewardPaid(msg.sender, reward);
    }
}`
  },
  {
    id: 'proxy-storage-collision',
    name: 'ProxyVault (Storage Collision & Hidden Backdoor)',
    category: 'Access Control & Storage',
    difficulty: 'Extreme Zero-Day',
    description: 'An upgradeable proxy pattern implementation with complex multi-level inheritance where a hidden base contract creates an unaligned storage slot collision with the admin pointer, enabling arbitrary takeover.',
    tags: ['Storage Collision', 'SWC-112', 'Delegatecall', 'Proxy Pattern', 'Backdoor'],
    hiddenFlawHint: 'The BaseAccessStorage contract declares a boolean flag and uint256 variable before the implementation slots, colliding with the Proxy slot 0 for _implementation or admin address.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract BaseAccessStorage {
    // Slot 0: initialized flag and paused status packed
    bool public isInitialized;
    bool public isPaused;
    // Slot 1: intended for fallback recipient
    address public fallbackAdmin;
}

contract VaultImplementation is BaseAccessStorage {
    // In unaligned upgradeable proxies, storage slot layout here collides with Proxy storage!
    address public vaultOwner; // Overwrites slot 2 or proxy owner!
    uint256 public protocolFee;
    mapping(address => uint256) public shares;

    event OwnerChanged(address indexed newOwner);

    function initialize(address _owner) external {
        require(!isInitialized, "Already initialized");
        isInitialized = true;
        vaultOwner = _owner;
        fallbackAdmin = _owner;
    }

    // Hidden backdoor function masked by assembly storage manipulation
    function updateEmergencyRecovery(address newAdmin) external {
        // Obfuscated delegate call or unchecked slot writing
        bytes32 slot = bytes32(uint256(0)); // Slot 0 collision
        assembly {
            sstore(slot, newAdmin)
        }
        emit OwnerChanged(newAdmin);
    }

    function executeVaultAction(address target, bytes calldata data) external {
        require(msg.sender == fallbackAdmin, "Not authorized");
        (bool success, ) = target.delegatecall(data);
        require(success, "Action failed");
    }
}`
  },
  {
    id: 'erc4626-share-inflation',
    name: 'YieldVault4626 (Share Inflation Zero-Day)',
    category: 'DeFi Flash-Exploit',
    difficulty: 'Hard',
    description: 'A standard ERC-4626 style vault vulnerable to the infamous "First Deposit / Share Inflation" attack, where an attacker donates assets directly to the contract to skew share prices and rob subsequent depositors.',
    tags: ['ERC-4626', 'Share Inflation', 'Rounding Error', 'DeFi Vault', 'Front-running'],
    hiddenFlawHint: 'totalShares == 0 initial condition allows an attacker to mint 1 wei of shares, donate 100 ETH directly to address(this), forcing subsequent depositors to receive 0 shares due to integer truncation.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title YieldVault4626
 * @notice Simplified ERC-4626 Vault implementation with share calculation flaw.
 */
contract YieldVault4626 {
    string public name = "Yield Share Vault";
    string public symbol = "YSV";
    
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;

    event Deposit(address indexed caller, address indexed owner, uint256 assets, uint256 shares);
    event Withdraw(address indexed caller, address indexed receiver, uint256 assets, uint256 shares);

    receive() external payable {}

    function totalAssets() public view returns (uint256) {
        return address(this).balance;
    }

    function deposit() external payable returns (uint256 shares) {
        require(msg.value > 0, "Zero assets");

        // CRITICAL SHARE INFLATION VULNERABILITY:
        // shares = (assets * totalSupply) / totalAssets
        // When totalAssets is inflated via direct transfer without minting shares,
        // shares rounds down to 0 for legitimate depositors!
        if (totalSupply == 0) {
            shares = msg.value;
        } else {
            shares = (msg.value * totalSupply) / (totalAssets() - msg.value);
        }

        require(shares > 0, "Cannot mint 0 shares");
        balanceOf[msg.sender] += shares;
        totalSupply += shares;

        emit Deposit(msg.sender, msg.sender, msg.value, shares);
    }

    function withdraw(uint256 shares) external returns (uint256 assets) {
        require(balanceOf[msg.sender] >= shares, "Insufficient shares");

        assets = (shares * totalAssets()) / totalSupply;
        balanceOf[msg.sender] -= shares;
        totalSupply -= shares;

        (bool sent, ) = msg.sender.call{value: assets}("");
        require(sent, "ETH transfer failed");

        emit Withdraw(msg.sender, msg.sender, assets, shares);
    }
}`
  },
  {
    id: 'tx-origin-governance',
    name: 'TreasuryDAO (tx.origin Phishing & Unchecked Low-Level Call)',
    category: 'Access Control & Storage',
    difficulty: 'Intermediate',
    description: 'A DAO treasury wallet that erroneously uses tx.origin for authentication and ignores low-level return values, leaving it open to phishing proxy attacks and silent failures.',
    tags: ['tx.origin', 'SWC-115', 'SWC-104', 'Unchecked Call', 'Phishing'],
    hiddenFlawHint: 'The authorization check `require(tx.origin == owner)` allows any malicious forwarding contract to act on behalf of the DAO owner if the owner calls into that contract.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

contract TreasuryDAO {
    address public owner;
    uint256 public proposalCount;

    event FundsDisbursed(address to, uint256 amount);

    constructor() payable {
        owner = msg.sender;
    }

    // VULNERABILITY: tx.origin authentication allows phishing attacks
    modifier onlyAdmin() {
        require(tx.origin == owner, "Only owner can execute");
        _;
    }

    function disburseGrant(address payable recipient, uint256 amount) external onlyAdmin {
        require(address(this).balance >= amount, "Not enough funds");
        
        // VULNERABILITY: Unchecked low-level call return value
        recipient.call{value: amount}("");
        
        emit FundsDisbursed(recipient, amount);
    }

    function transferOwnership(address newOwner) external onlyAdmin {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }
}`
  },
  {
    id: 'secure-vault-reference',
    name: 'BattleTestedVault (Clean & Fully Remediated Reference)',
    category: 'Safe Reference',
    difficulty: 'Elementary',
    description: 'A reference standard contract implementing OpenZeppelin ReentrancyGuard, strict Checks-Effects-Interactions, explicit access control, and mathematical invariant safety.',
    tags: ['Safe', 'ReentrancyGuard', 'CEI', 'OpenZeppelin Standard'],
    hiddenFlawHint: 'This contract contains no known security vulnerabilities; it serves as the benchmark ground truth for evaluating false-positive rates.',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;

    constructor() {
        _status = _NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

contract BattleTestedVault is ReentrancyGuard {
    mapping(address => uint256) private _balances;
    uint256 public totalDeposits;
    address public immutable owner;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        require(msg.value > 0, "Cannot deposit 0 ETH");
        _balances[msg.sender] += msg.value;
        totalDeposits += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0, "Cannot withdraw 0");
        require(_balances[msg.sender] >= amount, "Insufficient balance");

        // Checks-Effects-Interactions: state changes occur BEFORE external call
        _balances[msg.sender] -= amount;
        totalDeposits -= amount;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");

        emit Withdrawn(msg.sender, amount);
    }

    function getBalance(address user) external view returns (uint256) {
        return _balances[user];
    }
}`
  }
];
