export { HINKAL_WDK_SUPPORTED_CHAIN_IDS };
/** @typedef {import('@tetherto/wdk-wallet-evm').WalletAccountReadOnlyEvm} WalletAccountReadOnlyEvm */
/**
 * @typedef {Object} HinkalProtocolOptions
 * @property {import('@hinkal/common').HinkalConfig} [hinkalConfig] - Optional Hinkal SDK configuration.
 * @property {number | bigint} [chainId] - Optional chain guard; must match the wallet provider network.
 * @property {boolean} [useRelayer] - Use Hinkal relayer for withdraw/private-send flows (default: true).
 */
/**
 * @typedef {Object} TokenAmountOptions
 * @property {string} token - ERC-20 token contract address.
 * @property {number | bigint} amount - Token amount in base units.
 */
/**
 * @typedef {TokenAmountOptions & { recipient: string }} RecipientTransferOptions
 * @property {string} recipient - Recipient public address.
 */
/**
 * @typedef {Object} ShieldedBalance
 * @property {string} tokenAddress - ERC-20 token address.
 * @property {string} symbol - Token symbol.
 * @property {number} decimals - Token decimals.
 * @property {bigint} balance - Shielded balance in base units.
 */
/**
 * WDK adapter for Hinkal shielded transactions on EVM chains.
 *
 * Wraps a {@link WalletAccountEvm} instance and delegates privacy operations to `@hinkal/common`.
 * This follows the same community-module pattern as other WDK protocol packages.
 */
export default class HinkalProtocolEvm {
    /**
     * @param {WalletAccountEvm | WalletAccountReadOnlyEvm} account
     * @param {HinkalProtocolOptions} [options]
     */
    constructor(account: WalletAccountEvm | WalletAccountReadOnlyEvm, options?: HinkalProtocolOptions);
    /** @private */
    private _account;
    /** @private */
    private _options;
    /** @private @type {Hinkal<unknown> | null} */
    private _hinkal;
    /** @private @type {ReturnType<typeof EthersProviderAdapter> | null} */
    private _providerAdapter;
    /**
     * Returns supported EVM chain IDs for this module.
     *
     * @returns {readonly number[]}
     */
    getSupportedChainIds(): readonly number[];
    /**
     * Lazily initializes the Hinkal SDK for the wallet's current chain.
     *
     * @returns {Promise<Hinkal<unknown>>}
     */
    getHinkal(): Promise<Hinkal<unknown>>;
    /**
     * @returns {Promise<number>}
     */
    getChainId(): Promise<number>;
    /**
     * Shield tokens from the public wallet balance into the Hinkal private balance.
     *
     * @param {TokenAmountOptions} options
     * @returns {Promise<import('ethers').TransactionResponse | string>}
     */
    deposit({ token, amount }: TokenAmountOptions): Promise<import("ethers").TransactionResponse | string>;
    /**
     * Withdraw shielded tokens to a public recipient address.
     *
     * @param {RecipientTransferOptions} options
     * @returns {Promise<string>}
     */
    withdraw({ token, amount, recipient }: RecipientTransferOptions): Promise<string>;
    /**
     * Transfer shielded tokens to another Hinkal user (private-to-private).
     *
     * @param {RecipientTransferOptions} options
     * @returns {Promise<string>}
     */
    transfer({ token, amount, recipient }: RecipientTransferOptions): Promise<string>;
    /**
     * Private send from public balance to a public recipient in one flow.
     *
     * @param {RecipientTransferOptions} options
     * @returns {Promise<string>}
     */
    privateSendToPublic({ token, amount, recipient }: RecipientTransferOptions): Promise<string>;
    /**
     * Read shielded token balances for the connected wallet.
     *
     * @returns {Promise<ShieldedBalance[]>}
     */
    getShieldedBalances(): Promise<ShieldedBalance[]>;
    /**
     * Clears cached Hinkal state. Call when switching accounts or chains.
     */
    dispose(): void;
    /**
     * @param {number} chainId
     */
    assertSupportedChain(chainId: number): void;
    /**
     * @param {string} tokenAddress
     * @returns {Promise<import('@hinkal/common').ERC20Token>}
     */
    resolveToken(tokenAddress: string): Promise<import("@hinkal/common").ERC20Token>;
}
export type WalletAccountReadOnlyEvm = import("@tetherto/wdk-wallet-evm").WalletAccountReadOnlyEvm;
export type HinkalProtocolOptions = {
    /**
     * - Optional Hinkal SDK configuration.
     */
    hinkalConfig?: import("@hinkal/common").HinkalConfig;
    /**
     * - Optional chain guard; must match the wallet provider network.
     */
    chainId?: number | bigint;
    /**
     * - Use Hinkal relayer for withdraw/private-send flows (default: true).
     */
    useRelayer?: boolean;
};
export type TokenAmountOptions = {
    /**
     * - ERC-20 token contract address.
     */
    token: string;
    /**
     * - Token amount in base units.
     */
    amount: number | bigint;
};
export type RecipientTransferOptions = TokenAmountOptions & {
    recipient: string;
};
export type ShieldedBalance = {
    /**
     * - ERC-20 token address.
     */
    tokenAddress: string;
    /**
     * - Token symbol.
     */
    symbol: string;
    /**
     * - Token decimals.
     */
    decimals: number;
    /**
     * - Shielded balance in base units.
     */
    balance: bigint;
};
import { HINKAL_WDK_SUPPORTED_CHAIN_IDS } from './constants.js';
import { Hinkal } from '@hinkal/common';
import WalletAccountEvm from '@tetherto/wdk-wallet-evm';
