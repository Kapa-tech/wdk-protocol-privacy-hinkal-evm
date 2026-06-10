// SPDX-License-Identifier: Apache-2.0

'use strict'

import {
  getERC20Token,
  Hinkal,
  networkRegistry,
  preProcessing
} from '@hinkal/common'
import EthersProviderAdapter from '@hinkal/common/providers/EthersProviderAdapter'
import WalletAccountEvm from '@tetherto/wdk-wallet-evm'
import { HINKAL_WDK_SUPPORTED_CHAIN_IDS } from './constants.js'

export { HINKAL_WDK_SUPPORTED_CHAIN_IDS }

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
  constructor (account, options = {}) {
    if (!(account instanceof WalletAccountEvm)) {
      throw new Error('HinkalProtocolEvm currently requires a WalletAccountEvm signing account.')
    }

    const { provider } = account._config

    if (!provider) {
      throw new Error('The wallet account must have a provider configured.')
    }

    /** @private */
    this._account = account

    /** @private */
    this._options = {
      useRelayer: true,
      ...options,
      chainId: options.chainId === undefined ? undefined : Number(options.chainId)
    }

    /** @private @type {Hinkal<unknown> | null} */
    this._hinkal = null

    /** @private @type {ReturnType<typeof EthersProviderAdapter> | null} */
    this._providerAdapter = null
  }

  /**
   * Returns supported EVM chain IDs for this module.
   *
   * @returns {readonly number[]}
   */
  getSupportedChainIds () {
    return HINKAL_WDK_SUPPORTED_CHAIN_IDS
  }

  /**
   * Lazily initializes the Hinkal SDK for the wallet's current chain.
   *
   * @returns {Promise<Hinkal<unknown>>}
   */
  async getHinkal () {
    if (this._hinkal) return this._hinkal

    const chainId = await this.getChainId()
    this.assertSupportedChain(chainId)

    if (this._options.chainId !== undefined && this._options.chainId !== chainId) {
      throw new Error(`Configured chainId ${this._options.chainId} does not match wallet chain ${chainId}.`)
    }

    const network = networkRegistry[chainId]
    if (!network) {
      throw new Error(`Hinkal network metadata is unavailable for chain ${chainId}.`)
    }

    await preProcessing()

    const hinkal = new Hinkal(this._options.hinkalConfig)
    const providerAdapter = EthersProviderAdapter()
    providerAdapter.initSigner(this._account._account)
    await hinkal.initProviderAdapter(undefined, providerAdapter)
    await hinkal.initUserKeys()
    await hinkal.resetMerkle()
    await hinkal.switchNetwork(network)

    this._hinkal = hinkal
    this._providerAdapter = providerAdapter

    return hinkal
  }

  /**
   * @returns {Promise<number>}
   */
  async getChainId () {
    const { chainId } = await this._account._provider.getNetwork()
    return Number(chainId)
  }

  /**
   * Shield tokens from the public wallet balance into the Hinkal private balance.
   *
   * @param {TokenAmountOptions} options
   * @returns {Promise<import('ethers').TransactionResponse | string>}
   */
  async deposit ({ token, amount }) {
    const hinkal = await this.getHinkal()
    const erc20Token = await this.resolveToken(token)
    const normalizedAmount = normalizeAmount(amount)

    return await hinkal.deposit([erc20Token], [normalizedAmount])
  }

  /**
   * Withdraw shielded tokens to a public recipient address.
   *
   * @param {RecipientTransferOptions} options
   * @returns {Promise<string>}
   */
  async withdraw ({ token, amount, recipient }) {
    const hinkal = await this.getHinkal()
    const erc20Token = await this.resolveToken(token)
    const normalizedAmount = normalizeAmount(amount)

    return await hinkal.withdraw(
      [erc20Token],
      [normalizedAmount],
      recipient,
      !this._options.useRelayer
    )
  }

  /**
   * Transfer shielded tokens to another Hinkal user (private-to-private).
   *
   * @param {RecipientTransferOptions} options
   * @returns {Promise<string>}
   */
  async transfer ({ token, amount, recipient }) {
    const hinkal = await this.getHinkal()
    const erc20Token = await this.resolveToken(token)
    const normalizedAmount = normalizeAmount(amount)

    return await hinkal.transfer([erc20Token], [normalizedAmount], recipient)
  }

  /**
   * Private send from public balance to a public recipient in one flow.
   *
   * @param {RecipientTransferOptions} options
   * @returns {Promise<string>}
   */
  async privateSendToPublic ({ token, amount, recipient }) {
    const hinkal = await this.getHinkal()
    const erc20Token = await this.resolveToken(token)
    const normalizedAmount = normalizeAmount(amount)

    return await hinkal.depositAndWithdraw(erc20Token, [normalizedAmount], [recipient])
  }

  /**
   * Read shielded token balances for the connected wallet.
   *
   * @returns {Promise<ShieldedBalance[]>}
   */
  async getShieldedBalances () {
    const hinkal = await this.getHinkal()
    const chainId = await this.getChainId()
    const ethAddress = await this._account.getAddress()
    const balances = await hinkal.getBalances(chainId, undefined, undefined, ethAddress)

    return [...balances.entries()].map(([tokenAddress, tokenBalance]) => ({
      tokenAddress,
      symbol: tokenBalance.token.symbol,
      decimals: tokenBalance.token.decimals,
      balance: tokenBalance.balance
    }))
  }

  /**
   * Clears cached Hinkal state. Call when switching accounts or chains.
   */
  dispose () {
    this._providerAdapter?.release()
    this._providerAdapter = null
    this._hinkal = null
  }

  /**
   * @param {number} chainId
   */
  assertSupportedChain (chainId) {
    if (!HINKAL_WDK_SUPPORTED_CHAIN_IDS.includes(chainId)) {
      throw new Error(`Chain ${chainId} is not supported by @hinkal-protocol/wdk-protocol-privacy-hinkal-evm.`)
    }
  }

  /**
   * @param {string} tokenAddress
   * @returns {Promise<import('@hinkal/common').ERC20Token>}
   */
  async resolveToken (tokenAddress) {
    const chainId = await this.getChainId()
    return getERC20Token(tokenAddress, chainId)
  }
}

/**
 * @param {number | bigint} amount
 * @returns {bigint}
 */
function normalizeAmount (amount) {
  if (typeof amount !== 'bigint' && typeof amount !== 'number') {
    throw new Error("'amount' must be a number or bigint.")
  }

  const normalized = BigInt(amount)

  if (normalized <= 0n) {
    throw new Error("'amount' should be greater than zero.")
  }

  return normalized
}
