import { TestBed } from '@angular/core/testing';
import { CHAIN_CLIENT_FACTORY, CHAIN_INFO, ChainClientService } from './chain-client.service';
import {
	alice,
	bob,
	mockFactory,
	pointsDenom,
	signerFor,
	testChain,
	type MockClient,
} from './chain.mocks';

describe('ChainClientService', () => {
	let clients: MockClient[];
	let factory: ReturnType<typeof mockFactory>;
	let service: ChainClientService;

	beforeEach(() => {
		clients = [];
		factory = mockFactory(clients);
		TestBed.configureTestingModule({
			providers: [
				{ provide: CHAIN_CLIENT_FACTORY, useValue: factory },
				{ provide: CHAIN_INFO, useValue: testChain },
			],
		});
		service = TestBed.inject(ChainClientService);
	});

	it('creates one read-only client for queries', async () => {
		await service.reader();
		await service.reader();
		expect(factory).toHaveBeenCalledTimes(1);
		expect(factory).toHaveBeenCalledWith({ chain: testChain });
	});

	it('tries again after a failed connection', async () => {
		factory.mockRejectedValueOnce(new Error('node down'));
		await expect(service.reader()).rejects.toThrow('node down');
		await expect(service.reader()).resolves.toBeDefined();
		expect(factory).toHaveBeenCalledTimes(2);
	});

	it('returns balances in display units, the native coin first', async () => {
		const balances = await service.balances(alice);
		expect(clients[0]!.balances).toHaveBeenCalledWith(alice);
		expect(balances).toEqual([
			{
				denom: 'udemo',
				amount: '2500000',
				displayAmount: '2.5',
				label: 'demo',
				exponent: 6,
				native: true,
			},
			{
				denom: pointsDenom,
				amount: '42',
				displayAmount: '42',
				label: 'points',
				exponent: 0,
				native: false,
			},
		]);
	});

	it('refuses to send without a signer', async () => {
		const [native] = await service.balances(alice);
		await expect(
			service.send({ recipient: bob, denom: 'udemo', amount: '1', memo: '' }, native!),
		).rejects.toThrow('Connect a wallet first');
	});

	it('sends coins and tokens in base units through the signing client', async () => {
		await service.useSigner(signerFor(alice));
		expect(service.sender()).toBe(alice);
		const signing = clients[0]!;

		const [native, points] = await service.balances(alice);
		const result = await service.send(
			{ recipient: ` ${bob} `, denom: 'udemo', amount: '1.25', memo: 'rent' },
			native!,
		);
		expect(signing.send).toHaveBeenCalledWith(
			bob,
			[{ denom: 'udemo', amount: '1250000' }],
			'rent',
		);
		expect(result).toEqual({ hash: 'ABCDEF', height: 12, gasUsed: '61000' });

		await service.send({ recipient: bob, denom: pointsDenom, amount: '7', memo: '' }, points!);
		expect(signing.send).toHaveBeenLastCalledWith(
			bob,
			[{ denom: pointsDenom, amount: '7' }],
			'',
		);
	});

	it('replaces and forgets signers', async () => {
		await service.useSigner(signerFor(alice));
		await service.useSigner(signerFor(bob));
		expect(clients[0]!.disconnect).toHaveBeenCalled();
		expect(service.sender()).toBe(bob);

		service.clearSigner();
		expect(clients[1]!.disconnect).toHaveBeenCalled();
		expect(service.sender()).toBeNull();
	});
});
