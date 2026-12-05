import type { BalanceView } from './chain.interface';
import { toChainInfo } from './chain.data';
import {
	amountError,
	denomLabel,
	recipientError,
	shortAddress,
	toBalanceViews,
	toCoins,
	txUrl,
} from './chain.utils';

const coin = { name: 'Demo Coin', symbol: 'DEMO', base: 'udemo', display: 'demo', exponent: 6 };
const chainJsonFixture = {
	chainId: 'demo-local-1',
	name: 'Demo Chain',
	prefix: 'demo',
	coin,
	rpc: 'http://localhost:26657',
	rest: 'http://localhost:1317',
	gasPrice: '0.025',
};
// A valid 20-byte account address with the demo prefix, and the same key on the cosmos prefix.
const demoAddress = 'demo1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5t7aflj';
const cosmosAddress = 'cosmos1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5lzv7xu';
const token = 'factory/demo1qypqxpq9qcrsszg2pvxq6rs0zqg3yyc5t7aflj/points';

const native: BalanceView = {
	denom: 'udemo',
	amount: '1500000',
	displayAmount: '1.5',
	label: 'demo',
	exponent: 6,
	native: true,
};

describe('toChainInfo', () => {
	it('takes chain.json as it is for the local network', () => {
		const info = toChainInfo(chainJsonFixture, { rpc: '', rest: '' });
		expect(info).toEqual({
			chainId: 'demo-local-1',
			chainName: 'Demo Chain',
			prefix: 'demo',
			coin,
			rpc: 'http://localhost:26657',
			rest: 'http://localhost:1317',
			gasPrice: '0.025',
		});
	});

	it('lets the environment override the chain ID, endpoints and gas price', () => {
		const info = toChainInfo(chainJsonFixture, {
			chainId: 'demo-testnet-1',
			rpc: 'https://rpc.example.org',
			rest: 'https://rest.example.org',
			gasPrice: '0.1',
		});
		expect(info.chainId).toBe('demo-testnet-1');
		expect(info.rpc).toBe('https://rpc.example.org');
		expect(info.rest).toBe('https://rest.example.org');
		expect(info.gasPrice).toBe('0.1');
	});
});

describe('denomLabel', () => {
	it('shortens token and IBC denoms', () => {
		expect(denomLabel(token)).toBe('points');
		expect(
			denomLabel('ibc/27394FB092D2ECCD56123C74F36E4C1F926001CEADA9CA97EA622B25F41E5EB2'),
		).toBe('ibc/27394F');
		expect(denomLabel('stake')).toBe('stake');
	});
});

describe('toBalanceViews', () => {
	it('puts the native coin first in display units and shows tokens with or without metadata', () => {
		const units = new Map([
			['factory/x/gold', { base: 'factory/x/gold', display: 'gold', exponent: 2 }],
			[token, undefined],
		]);
		const views = toBalanceViews(
			[
				{ denom: token, amount: '42' },
				{ denom: 'factory/x/gold', amount: '1250' },
				{ denom: 'udemo', amount: '1500000' },
			],
			units,
			{ coin },
		);

		expect(
			views.map((view) => [view.label, view.displayAmount, view.exponent, view.native]),
		).toEqual([
			['demo', '1.5', 6, true],
			['points', '42', 0, false],
			['gold', '12.5', 2, false],
		]);
	});

	it('shows the native coin at zero when the account has none', () => {
		const views = toBalanceViews([], new Map(), { coin });
		expect(views).toEqual([{ ...native, amount: '0', displayAmount: '0' }]);
	});
});

describe('recipientError', () => {
	it('accepts an address of this chain', () => {
		expect(recipientError(demoAddress, 'demo')).toBeNull();
		expect(recipientError(`  ${demoAddress} `, 'demo')).toBeNull();
	});

	it('explains what is wrong', () => {
		expect(recipientError('', 'demo')).toBe('Enter the recipient address');
		expect(recipientError(cosmosAddress, 'demo')).toBe('The address belongs to another chain');
		expect(recipientError('demo1notanaddress', 'demo')).toBe('This is not a valid address');
		expect(recipientError(demoAddress.slice(0, -1) + 'q', 'demo')).toBe(
			'This is not a valid address',
		);
	});
});

describe('amountError', () => {
	it('accepts an amount up to the balance', () => {
		expect(amountError('1.5', native)).toBeNull();
		expect(amountError('0.000001', native)).toBeNull();
	});

	it('explains what is wrong', () => {
		expect(amountError('', native)).toBe('Enter an amount');
		expect(amountError('1', undefined)).toBe('Choose what to send');
		expect(amountError('abc', native)).toBe('Enter a number, such as 1.5');
		expect(amountError('-1', native)).toBe('Enter a number, such as 1.5');
		expect(amountError('0.0000001', native)).toBe('Too many decimal places for this coin');
		expect(amountError('0', native)).toBe('The amount must be more than zero');
		expect(amountError('1.6', native)).toBe('Not enough balance');
	});

	it('uses whole base units for a token without metadata', () => {
		const points: BalanceView = {
			...native,
			denom: token,
			amount: '42',
			label: 'points',
			exponent: 0,
			native: false,
		};
		expect(amountError('42', points)).toBeNull();
		expect(amountError('0.5', points)).toBe('Too many decimal places for this coin');
	});
});

describe('toCoins', () => {
	it('converts display units to base units', () => {
		expect(toCoins('1.25', native)).toEqual([{ denom: 'udemo', amount: '1250000' }]);
	});
});

describe('txUrl and shortAddress', () => {
	it('links to the explorer, or to the RPC answer', () => {
		expect(txUrl('AB', { explorerTxUrl: 'https://explorer.example.org/tx/{hash}' })).toBe(
			'https://explorer.example.org/tx/AB',
		);
		expect(txUrl('AB', { explorerTxUrl: '' }, 'http://localhost:26657/')).toBe(
			'http://localhost:26657/tx?hash=0xAB',
		);
	});

	it('shortens long addresses only', () => {
		expect(shortAddress(demoAddress)).toBe('demo1qypqx...t7aflj');
		expect(shortAddress('demo1short')).toBe('demo1short');
	});
});
