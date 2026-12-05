// Sends a coin and a token through WalletService and ChainClientService on a real chain, with a
// mnemonic signer standing in for Keplr. Skipped unless CHAIN_E2E_MNEMONIC is set; see
// tools/e2e-chain.sh, which starts a demo chain and runs it.
import { TestBed } from '@angular/core/testing';
import { createChainClient, signerFromMnemonic, type ChainInfo } from '@wawjs/blockchain-client';
import { CHAIN_INFO, ChainClientService } from './chain-client.service';
import type { KeplrWallet } from './chain.interface';
import { KEPLR, WalletService } from './wallet.service';

const env = globalThis.process?.env ?? {};
const mnemonic = env['CHAIN_E2E_MNEMONIC'] ?? '';
const recipient = env['CHAIN_E2E_RECIPIENT'] ?? '';

const chain: ChainInfo = {
	chainId: env['CHAIN_E2E_CHAIN_ID'] ?? 'demo-local-1',
	chainName: 'Demo Chain',
	prefix: 'demo',
	coin: { name: 'Demo Coin', symbol: 'DEMO', base: 'udemo', display: 'demo', exponent: 6 },
	rpc: env['CHAIN_E2E_RPC'] ?? 'http://127.0.0.1:26657',
	rest: env['CHAIN_E2E_REST'] ?? 'http://127.0.0.1:1317',
	gasPrice: '0.025',
};

describe.skipIf(!mnemonic)('dApp services on a real chain', () => {
	it('connects a wallet, reads balances and sends a coin and a token', async () => {
		const signer = await signerFromMnemonic(mnemonic, chain);
		const [account] = await signer.getAccounts();
		const sender = account!.address;

		// The test account creates a token and mints some to itself, outside the app.
		const admin = await createChainClient({ chain, signer });
		const subdenom = `e2e${Date.now()}`;
		const { denom } = await admin.token.createDenom({ subdenom, maxSupply: '0' });
		await admin.token.mint({ amount: { denom, amount: '100' }, recipient: sender });
		admin.disconnect();

		const keplr: KeplrWallet = {
			experimentalSuggestChain: async () => undefined,
			enable: async () => undefined,
			getKey: async () => ({ name: 'e2e', bech32Address: sender, isNanoLedger: false }),
			getOfflineSignerAuto: async () => signer,
		};
		TestBed.configureTestingModule({
			providers: [
				{ provide: CHAIN_INFO, useValue: chain },
				{ provide: KEPLR, useValue: () => keplr },
			],
		});
		const wallet = TestBed.inject(WalletService);
		const client = TestBed.inject(ChainClientService);

		expect(await wallet.connect()).toBe(true);
		expect(wallet.account()?.address).toBe(sender);

		const balances = await client.balances(sender);
		const native = balances.find((balance) => balance.native)!;
		const token = balances.find((balance) => balance.denom === denom)!;
		expect(native.label).toBe('demo');
		expect(token).toMatchObject({ amount: '100', label: subdenom, exponent: 0 });

		const before = await client.balances(recipient);
		const coinTx = await client.send(
			{ recipient, denom: 'udemo', amount: '0.5', memo: 'e2e' },
			native,
		);
		expect(coinTx.hash).toMatch(/^[0-9A-F]{64}$/);
		const tokenTx = await client.send({ recipient, denom, amount: '7', memo: '' }, token);
		expect(tokenTx.height).toBeGreaterThan(0);

		const after = await client.balances(recipient);
		const nativeOf = (list: typeof after) => BigInt(list.find((b) => b.native)?.amount ?? '0');
		expect(nativeOf(after) - nativeOf(before)).toBe(500000n);
		expect(after.find((balance) => balance.denom === denom)?.amount).toBe('7');

		wallet.disconnect();
		(await client.reader()).disconnect();
	}, 60_000);
});
