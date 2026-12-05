import type { ChainClientOptions, CoinInfo } from '@wawjs/blockchain-client';

/**
 * The chain info file that `blockchain-chain site` writes into `docs/chain.json` of a chain
 * repository (`make site`). The app bundles one in `src/data/chain/chain.json`.
 */
export interface ChainJson {
	chainId: string;
	name: string;
	description?: string;
	prefix: string;
	coin: CoinInfo;
	rpc?: string;
	rest?: string;
	gasPrice?: string;
	repository?: string;
	network?: string;
}

/** A signer as CosmJS and blockchain-client accept it. */
export type ChainSigner = NonNullable<ChainClientOptions['signer']>;

/** One balance ready to show: amounts in base and display units. */
export interface BalanceView {
	denom: string;
	/** Amount in base units, as stored on chain. */
	amount: string;
	/** Amount in display units, such as "1.5". */
	displayAmount: string;
	/** Short name of the unit, such as "demo" or "points". */
	label: string;
	/** Decimals of the display unit over the base denom (0 for a token without metadata). */
	exponent: number;
	/** True for the native coin, which also pays the fees. */
	native: boolean;
}

/** A transfer as the form fills it: the amount is in display units. */
export interface SendRequest {
	recipient: string;
	denom: string;
	amount: string;
	memo: string;
}

/** A transaction the chain accepted. */
export interface SendResult {
	hash: string;
	height: number;
	gasUsed: string;
}

/** What the REST endpoint says about the node. */
export interface NodeStatus {
	chainId: string;
	latestHeight: string;
	appVersion: string;
}

export type WalletStatus = 'disconnected' | 'connecting' | 'connected';

/** The account a wallet connected. */
export interface WalletAccount {
	address: string;
	/** The name of the key in the wallet. */
	name: string;
	/** A Ledger signs Amino JSON only; blockchain-client handles that. */
	isLedger: boolean;
}

/** The part of the Keplr key the app reads. */
export interface KeplrKey {
	name: string;
	bech32Address: string;
	isNanoLedger: boolean;
}

/**
 * The part of `window.keplr` the app uses (Keplr, and wallets with the same API such as Leap's
 * Keplr mode). Kept small on purpose, so tests can mock it.
 */
export interface KeplrWallet {
	experimentalSuggestChain(chainInfo: unknown): Promise<void>;
	enable(chainIds: string | string[]): Promise<void>;
	getKey(chainId: string): Promise<KeplrKey>;
	getOfflineSignerAuto(chainId: string): Promise<ChainSigner>;
}
