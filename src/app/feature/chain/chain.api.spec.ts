import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ChainApi } from './chain.api';

describe('ChainApi', () => {
	it('reads the chain ID, app version and latest block from REST', async () => {
		TestBed.configureTestingModule({
			providers: [provideHttpClient(), provideHttpClientTesting()],
		});
		const api = TestBed.inject(ChainApi);
		const http = TestBed.inject(HttpTestingController);

		const status = api.nodeStatus('http://localhost:1317/');
		http.expectOne('http://localhost:1317/cosmos/base/tendermint/v1beta1/node_info').flush({
			default_node_info: { network: 'demo-local-1' },
			application_version: { version: '0.1.1' },
		});
		http.expectOne('http://localhost:1317/cosmos/base/tendermint/v1beta1/blocks/latest').flush({
			sdk_block: { header: { height: '321' } },
		});

		expect(await status).toEqual({
			chainId: 'demo-local-1',
			appVersion: '0.1.1',
			latestHeight: '321',
		});
		http.verify();
	});
});
