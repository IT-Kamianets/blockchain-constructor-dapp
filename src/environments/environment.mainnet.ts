import { environment as local } from './environment';
import type { AppEnvironment } from './environment.interface';

/**
 * Mainnet. Fill in the chain ID and the public endpoints of your mainnet, then build with
 * `npm run build:mainnet`.
 */
export const environment: AppEnvironment = {
	...local,
	network: 'mainnet',
	chainId: 'demo-1',
	rpc: 'https://rpc.example.org',
	rest: 'https://rest.example.org',
};
