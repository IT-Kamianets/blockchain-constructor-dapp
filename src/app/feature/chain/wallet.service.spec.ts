import { TestBed } from '@angular/core/testing';
import { walletChainInfo } from '@wawjs/blockchain-client';
import { CHAIN_CLIENT_FACTORY, CHAIN_INFO, ChainClientService } from './chain-client.service';
import { alice, bob, mockFactory, mockKeplr, testChain, type MockKeplr } from './chain.mocks';
import { KEPLR, KEPLR_ACCOUNT_EVENT, WalletService } from './wallet.service';

describe('WalletService', () => {
	let keplr: MockKeplr | undefined;
	let wallet: WalletService;
	let client: ChainClientService;

	function setup(withKeplr = true) {
		keplr = withKeplr ? mockKeplr() : undefined;
		TestBed.configureTestingModule({
			providers: [
				{ provide: CHAIN_CLIENT_FACTORY, useValue: mockFactory() },
				{ provide: CHAIN_INFO, useValue: testChain },
				{ provide: KEPLR, useValue: () => keplr },
			],
		});
		wallet = TestBed.inject(WalletService);
		client = TestBed.inject(ChainClientService);
	}

	beforeEach(() => localStorage.clear());

	it('says when Keplr is not installed', async () => {
		setup(false);
		expect(wallet.isAvailable()).toBe(false);
		expect(await wallet.connect()).toBe(false);
		expect(wallet.status()).toBe('disconnected');
		expect(wallet.error()).toBe('Keplr is not installed in this browser');
	});

	it('suggests the chain, enables it and connects the account with its signer', async () => {
		setup();
		expect(await wallet.connect()).toBe(true);

		expect(keplr!.experimentalSuggestChain).toHaveBeenCalledWith(walletChainInfo(testChain));
		expect(keplr!.enable).toHaveBeenCalledWith('demo-local-1');
		expect(keplr!.getOfflineSignerAuto).toHaveBeenCalledWith('demo-local-1');
		expect(wallet.status()).toBe('connected');
		expect(wallet.account()).toEqual({ address: alice, name: 'test key', isLedger: false });
		expect(client.sender()).toBe(alice);
	});

	it('stays disconnected when the user declines in the wallet', async () => {
		setup();
		keplr!.enable.mockRejectedValueOnce(new Error('Request rejected'));
		expect(await wallet.connect()).toBe(false);
		expect(wallet.status()).toBe('disconnected');
		expect(wallet.account()).toBeNull();
		expect(wallet.error()).toBe('Request rejected');
		expect(client.sender()).toBeNull();
	});

	it('follows an account change in the wallet', async () => {
		setup();
		await wallet.connect();

		keplr!.address = bob;
		window.dispatchEvent(new Event(KEPLR_ACCOUNT_EVENT));
		await vi.waitFor(() => expect(wallet.account()?.address).toBe(bob));
		expect(client.sender()).toBe(bob);
	});

	it('ignores account changes while disconnected', async () => {
		setup();
		window.dispatchEvent(new Event(KEPLR_ACCOUNT_EVENT));
		await Promise.resolve();
		expect(keplr!.getKey).not.toHaveBeenCalled();
	});

	it('disconnects and is not restored after a reload', async () => {
		setup();
		await wallet.connect();
		wallet.disconnect();
		expect(wallet.status()).toBe('disconnected');
		expect(wallet.account()).toBeNull();
		expect(client.sender()).toBeNull();

		await wallet.restore();
		expect(keplr!.enable).toHaveBeenCalledTimes(1);
	});

	it('reconnects after a reload when the user had connected', async () => {
		setup();
		await wallet.connect();
		TestBed.resetTestingModule();

		setup();
		await wallet.restore();
		expect(wallet.status()).toBe('connected');
		expect(wallet.account()?.address).toBe(alice);
	});
});
