import type { AppEnvironment } from './environment.interface';

/**
 * Local network: the demo chain of blockchain-constructor-chain started with `make serve` (or the
 * node of `scripts/smoke-test.sh`) on this machine. The default for `ng serve` and `ng build`.
 */
export const environment: AppEnvironment = {
	network: 'local',
	// The chain ID, name, prefix and coin come from src/data/chain/chain.json; set chainId here
	// only when this network's chain ID differs from it.
	rpc: 'http://localhost:26657',
	rest: 'http://localhost:1317',
	explorerTxUrl: '',
	defaultLanguage: 'ua',
	languages: [
		{
			code: 'ua',
			name: 'Ukrainian',
			nativeName: 'Українська',
			flagSrc: 'flags/ukraine.svg',
			htmlLang: 'uk',
		},
		{
			code: 'en',
			name: 'English',
			nativeName: 'English',
			flagSrc: 'flags/united-kingdom.svg',
			htmlLang: 'en',
		},
	],
};
