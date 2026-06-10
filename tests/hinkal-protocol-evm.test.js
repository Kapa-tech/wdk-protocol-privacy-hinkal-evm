// SPDX-License-Identifier: Apache-2.0

import { jest } from '@jest/globals'
import { HINKAL_WDK_SUPPORTED_CHAIN_IDS } from '../src/constants.js'

jest.unstable_mockModule('@hinkal/common', () => ({
  Hinkal: class Hinkal {},
  getERC20Token: jest.fn(),
  networkRegistry: {},
  preProcessing: jest.fn(async () => {})
}))

jest.unstable_mockModule('@hinkal/common/providers/EthersProviderAdapter', () => ({
  default: () => ({
    initSigner: jest.fn(),
    release: jest.fn()
  })
}))

const { default: HinkalProtocolEvm } = await import('../src/hinkal-protocol-evm.js')
const WalletAccountEvm = (await import('@tetherto/wdk-wallet-evm')).default

describe('HinkalProtocolEvm', () => {
  test('exposes supported chain ids', () => {
    expect(HINKAL_WDK_SUPPORTED_CHAIN_IDS).toEqual([1, 10, 8453, 137, 42161])
  })

  test('requires a signing WalletAccountEvm with provider', () => {
    expect(() => new HinkalProtocolEvm({ _config: {} })).toThrow(
      'HinkalProtocolEvm currently requires a WalletAccountEvm signing account.'
    )
  })

  test('rejects unsupported chains', async () => {
    const account = Object.create(WalletAccountEvm.prototype)
    account._config = { provider: {} }
    account._provider = {
      async getNetwork () {
        return { chainId: 999n }
      }
    }

    const protocol = new HinkalProtocolEvm(account)

    await expect(protocol.getHinkal()).rejects.toThrow('Chain 999 is not supported')
  })
})
