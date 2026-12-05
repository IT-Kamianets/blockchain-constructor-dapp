/** Public configuration of one network. Never put a secret here: it ships to every browser. */
export interface AppEnvironment {
	/** Network name shown in the app: local, testnet or mainnet. */
	network: string;
	/** Chain ID of this network, when it differs from chain.json (testnets and mainnets do). */
	chainId?: string;
	/** CometBFT RPC address. The app and the wallet send transactions through it. */
	rpc: string;
	/** Cosmos SDK REST (LCD) address. The wallet needs it, the app reads the node status from it. */
	rest: string;
	/** Gas price in the native coin, when it differs from chain.json. */
	gasPrice?: string;
	/** Explorer page of a transaction with `{hash}` in it; empty links to the RPC /tx answer. */
	explorerTxUrl: string;
	defaultLanguage: string;
	languages: AppLanguage[];
}

export interface AppLanguage {
	code: string;
	name: string;
	nativeName: string;
	flagSrc: string;
	htmlLang: string;
}
