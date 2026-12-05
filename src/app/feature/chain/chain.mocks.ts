// Test doubles for the service specs: a blockchain-client connection and a Keplr wallet.
import { vi } from 'vitest';
import type { ChainClient, ChainInfo } from '@wawjs/blockchain-client';
import type { ChainSigner, KeplrWallet } from './chain.interface';

export const testChain: ChainInfo = {
	chainId: 'demo-local-1',
	chainName: 'Demo Chain',
	prefix: 'demo',
	coin: { name: 'Demo Coin', symbol: 'DEMO', base: 'udemo', display: 'demo', exponent: 6 },
	rpc: 'http://localhost:26657',
	rest: 'http://localhost:1317',
	gasPrice: '0.025',
};

export const alice = 'demo1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5t7aflj';
export const bob = 'demo1v4nxw6rfdf4kcmtwdac8zunnw36hvamctx0hjy';
export const pointsDenom = `factory/${alice}/points`;

export interface MockClient {
	sender?: string;
	balances: ReturnType<typeof vi.fn>;
	unit: ReturnType<typeof vi.fn>;
	send: ReturnType<typeof vi.fn>;
	disconnect: ReturnType<typeof vi.fn>;
}

export function mockClient(sender?: string): MockClient {
	return {
		sender,
		balances: vi.fn(async () => [
			{ denom: pointsDenom, amount: '42' },
			{ denom: 'udemo', amount: '2500000', display: '2.5 demo' },
		]),
		unit: vi.fn(async (denom: string) => (denom === 'udemo' ? testChain.coin : undefined)),
		send: vi.fn(async () => ({
			transactionHash: 'ABCDEF',
			height: 12,
			gasUsed: 61000n,
			response: {},
		})),
		disconnect: vi.fn(),
	};
}

/** A factory like createChainClient: a signer gives a client with that sender. */
export function mockFactory(clients: MockClient[] = []) {
	return vi.fn(async (options: { signer?: ChainSigner }) => {
		const accounts = options.signer ? await options.signer.getAccounts() : [];
		const client = mockClient(accounts[0]?.address);
		clients.push(client);
		return client as unknown as ChainClient;
	});
}

export function signerFor(address: string): ChainSigner {
	return {
		getAccounts: async () => [{ address, algo: 'secp256k1', pubkey: new Uint8Array(33) }],
		signDirect: vi.fn(),
	} as unknown as ChainSigner;
}

export interface MockKeplr extends KeplrWallet {
	address: string;
	experimentalSuggestChain: ReturnType<typeof vi.fn> & KeplrWallet['experimentalSuggestChain'];
	enable: ReturnType<typeof vi.fn> & KeplrWallet['enable'];
	getKey: ReturnType<typeof vi.fn> & KeplrWallet['getKey'];
	getOfflineSignerAuto: ReturnType<typeof vi.fn> & KeplrWallet['getOfflineSignerAuto'];
}

export function mockKeplr(address = alice): MockKeplr {
	const keplr = {
		address,
		experimentalSuggestChain: vi.fn(async () => undefined),
		enable: vi.fn(async () => undefined),
		getKey: vi.fn(async () => ({
			name: 'test key',
			bech32Address: keplr.address,
			isNanoLedger: false,
		})),
		getOfflineSignerAuto: vi.fn(async () => signerFor(keplr.address)),
	};
	return keplr as unknown as MockKeplr;
}
