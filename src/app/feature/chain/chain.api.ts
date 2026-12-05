import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { chainInfo } from './chain.data';
import type { NodeStatus } from './chain.interface';

interface NodeInfoResponse {
	default_node_info?: { network?: string };
	application_version?: { version?: string };
}

interface LatestBlockResponse {
	block?: { header?: { height?: string } };
	sdk_block?: { header?: { height?: string } };
}

/** REST (LCD) reads of the chain. Transactions go through blockchain-client and the wallet. */
@Service()
export class ChainApi {
	private readonly _http = inject(HttpClient);

	/** Chain ID, latest block and app version of the node behind the REST endpoint. */
	async nodeStatus(rest = chainInfo.rest ?? ''): Promise<NodeStatus> {
		const base = rest.replace(/\/$/, '');
		const [info, block] = await Promise.all([
			firstValueFrom(
				this._http.get<NodeInfoResponse>(
					`${base}/cosmos/base/tendermint/v1beta1/node_info`,
				),
			),
			firstValueFrom(
				this._http.get<LatestBlockResponse>(
					`${base}/cosmos/base/tendermint/v1beta1/blocks/latest`,
				),
			),
		]);

		return {
			chainId: info.default_node_info?.network ?? '',
			appVersion: info.application_version?.version ?? '',
			latestHeight: block.sdk_block?.header?.height ?? block.block?.header?.height ?? '',
		};
	}
}
