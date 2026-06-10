// SPDX-License-Identifier: Apache-2.0

'use strict'

/**
 * EVM chain IDs supported by both WDK and Hinkal mainnet deployments.
 * @type {readonly number[]}
 */
export const HINKAL_WDK_SUPPORTED_CHAIN_IDS = Object.freeze([
  1, // Ethereum
  10, // Optimism
  8453, // Base
  137, // Polygon
  42161 // Arbitrum
])
