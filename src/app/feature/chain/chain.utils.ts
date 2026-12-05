import { fromBech32 } from '@cosmjs/encoding';
import { toBase, toDisplay, type ChainInfo, type UnitInfo } from '@wawjs/blockchain-client';
import type { AppEnvironment } from '../../../environments/environment.interface';
import type { BalanceView } from './chain.interface';

/**
 * A short name for a denom without metadata: the subdenom of a token (`factory/<creator>/points`
 * is `points`) or the start of an IBC hash.
 */
export function denomLabel(denom: string): string {
	if (denom.startsWith('factory/')) {
		return denom.split('/').slice(2).join('/') || denom;
	}
	if (denom.startsWith('ibc/')) {
		return `ibc/${denom.slice(4, 10)}`;
	}
	return denom;
}

/**
 * Balances ready to show, the native coin first (shown even at zero, it pays the fees), then the
 * tokens by denom. `units` holds the bank metadata of each denom; a denom without it is shown in
 * base units.
 */
export function toBalanceViews(
	coins: readonly { denom: string; amount: string }[],
	units: ReadonlyMap<string, UnitInfo | undefined>,
	chain: Pick<ChainInfo, 'coin'>,
): BalanceView[] {
	const views = coins.map((coin): BalanceView => {
		const native = coin.denom === chain.coin.base;
		const unit = native ? chain.coin : units.get(coin.denom);
		return {
			denom: coin.denom,
			amount: coin.amount,
			displayAmount: unit ? toDisplay(coin.amount, unit) : coin.amount,
			label: unit && unit.display !== coin.denom ? unit.display : denomLabel(coin.denom),
			exponent: unit?.exponent ?? 0,
			native,
		};
	});

	if (!views.some((view) => view.native)) {
		views.push({
			denom: chain.coin.base,
			amount: '0',
			displayAmount: '0',
			label: chain.coin.display,
			exponent: chain.coin.exponent,
			native: true,
		});
	}

	return views.sort((a, b) =>
		a.native !== b.native ? (a.native ? -1 : 1) : a.denom.localeCompare(b.denom),
	);
}

/** Why an address cannot receive on this chain, or null when it can. The text is a translation key. */
export function recipientError(address: string, prefix: string): string | null {
	const value = address.trim();
	if (!value) {
		return 'Enter the recipient address';
	}
	try {
		// The explicit limit (the bech32 maximum length) matters: CosmJS 0.39 defaults to Infinity,
		// which @scure/base 2.4 rejects, so every address would look invalid.
		const decoded = fromBech32(value, 90);
		if (decoded.prefix !== prefix) {
			return 'The address belongs to another chain';
		}
		if (decoded.data.length !== 20 && decoded.data.length !== 32) {
			return 'This is not an account address';
		}
	} catch {
		return 'This is not a valid address';
	}
	return null;
}

/**
 * Why an amount in display units cannot be sent from a balance, or null when it can. The text is
 * a translation key.
 */
export function amountError(amount: string, balance: BalanceView | undefined): string | null {
	const value = amount.trim();
	if (!value) {
		return 'Enter an amount';
	}
	if (!balance) {
		return 'Choose what to send';
	}
	let base: bigint;
	try {
		base = BigInt(toBase(value, unitOf(balance)));
	} catch {
		return /^\d+(\.\d+)?$/.test(value)
			? 'Too many decimal places for this coin'
			: 'Enter a number, such as 1.5';
	}
	if (base <= 0n) {
		return 'The amount must be more than zero';
	}
	if (base > BigInt(balance.amount)) {
		return 'Not enough balance';
	}
	return null;
}

/** The coins to send for an amount in display units. Throws on an invalid amount. */
export function toCoins(amount: string, balance: BalanceView): { denom: string; amount: string }[] {
	return [{ denom: balance.denom, amount: toBase(amount.trim(), unitOf(balance)) }];
}

/** Where to look at a transaction: the explorer of the network, or the RPC answer for it. */
export function txUrl(
	hash: string,
	env: Pick<AppEnvironment, 'explorerTxUrl'>,
	rpc?: string,
): string {
	if (env.explorerTxUrl) {
		return env.explorerTxUrl.replace('{hash}', hash);
	}
	return rpc ? `${rpc.replace(/\/$/, '')}/tx?hash=0x${hash}` : '';
}

/** A shortened address for small screens: demo1abcd...wxyz. */
export function shortAddress(address: string): string {
	return address.length > 20 ? `${address.slice(0, 10)}...${address.slice(-6)}` : address;
}

function unitOf(balance: BalanceView): UnitInfo {
	return { base: balance.denom, display: balance.label, exponent: balance.exponent };
}
