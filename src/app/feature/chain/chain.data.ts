// Kept free of runtime imports from blockchain-client and CosmJS: the layout reads this file, so
// anything it imports lands in the initial bundle instead of the lazy wallet page.
import type { ChainInfo } from '@wawjs/blockchain-client';
import { environment } from '../../../environments/environment';
import type { AppEnvironment } from '../../../environments/environment.interface';
import chainFile from '../../../data/chain/chain.json';
import type { ChainJson } from './chain.interface';

/** The chain info of blockchain-client from chain.json and the endpoints of one network. */
export function toChainInfo(
	json: ChainJson,
	env: Pick<AppEnvironment, 'chainId' | 'rpc' | 'rest' | 'gasPrice'>,
): ChainInfo {
	return {
		chainId: env.chainId || json.chainId,
		chainName: json.name,
		prefix: json.prefix,
		coin: { ...json.coin },
		rpc: env.rpc || json.rpc,
		rest: env.rest || json.rest,
		gasPrice: env.gasPrice || json.gasPrice || '0',
	};
}

/** The chain this app works with, from chain.json (replace the file for another chain). */
export const chainJson: ChainJson = chainFile;

/** chain.json with the endpoints of the network this build is for (src/environments). */
export const chainInfo = toChainInfo(chainJson, environment);

export const network = environment.network;
