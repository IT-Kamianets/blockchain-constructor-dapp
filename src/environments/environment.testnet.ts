import { environment as local } from './environment';
import type { AppEnvironment } from './environment.interface';

/**
 * Public testnet. Fill in the chain ID and the public endpoints of your testnet (the
 * `networks.testnet` entry of chain.yaml and the addresses `make site` writes), then build with
 * `npm run build:testnet`.
 */
export const environment: AppEnvironment = {
	...local,
	network: 'testnet',
	chainId: 'demo-testnet-1',
	rpc: 'https://rpc.testnet.example.org',
	rest: 'https://rest.testnet.example.org',
};
