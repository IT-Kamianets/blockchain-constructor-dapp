import { InjectionToken, Service, inject, signal } from '@angular/core';
import {
	createChainClient,
	type ChainClient,
	type ChainClientOptions,
	type ChainInfo,
	type UnitInfo,
} from '@wawjs/blockchain-client';
import { chainInfo } from './chain.data';
import type { BalanceView, ChainSigner, SendRequest, SendResult } from './chain.interface';
import { toBalanceViews, toCoins } from './chain.utils';

/** Creates blockchain-client connections; replaced by a mock in tests. */
export const CHAIN_CLIENT_FACTORY = new InjectionToken<
	(options: ChainClientOptions) => Promise<ChainClient>
>('CHAIN_CLIENT_FACTORY', { providedIn: 'root', factory: () => createChainClient });

/** The chain this app talks to; replaced in tests. */
export const CHAIN_INFO = new InjectionToken<ChainInfo>('CHAIN_INFO', {
	providedIn: 'root',
	factory: () => chainInfo,
});

/**
 * The connection to the chain through blockchain-client: a read-only client for queries and,
 * once a wallet is connected, a signing client for transactions. Only call it in the browser:
 * pages start it after render, so prerendering never opens a connection.
 */
@Service()
export class ChainClientService {
	readonly chain = inject(CHAIN_INFO);
	private readonly _create = inject(CHAIN_CLIENT_FACTORY);
	private _reader: Promise<ChainClient> | null = null;
	private _signing: ChainClient | null = null;

	/** The address that signs, or null when no wallet is connected. */
	readonly sender = signal<string | null>(null);

	/** The read-only client, created on first use (and again after a failed attempt). */
	reader(): Promise<ChainClient> {
		if (!this._reader) {
			this._reader = this._create({ chain: this.chain }).catch((error: unknown) => {
				this._reader = null;
				throw error;
			});
		}
		return this._reader;
	}

	/** Signs from now on with this signer (a wallet), replacing the previous one. */
	async useSigner(signer: ChainSigner): Promise<void> {
		const client = await this._create({ chain: this.chain, signer });
		this._signing?.disconnect();
		this._signing = client;
		this.sender.set(client.sender ?? null);
	}

	/** Forgets the signer; queries keep working. */
	clearSigner(): void {
		this._signing?.disconnect();
		this._signing = null;
		this.sender.set(null);
	}

	/** Every balance of an address with display amounts, the native coin first. */
	async balances(address: string): Promise<BalanceView[]> {
		const client = await this.reader();
		const coins = await client.balances(address);
		const units = new Map<string, UnitInfo | undefined>();
		await Promise.all(
			coins.map(async (coin) => units.set(coin.denom, await client.unit(coin.denom))),
		);
		return toBalanceViews(coins, units, this.chain);
	}

	/**
	 * Sends coins or tokens from the connected wallet. The wallet asks the user to approve; the fee
	 * is estimated by simulation and paid in the native coin. Throws when the chain rejects it
	 * (blockchain-client's TxError) or the user declines in the wallet.
	 */
	async send(request: SendRequest, balance: BalanceView): Promise<SendResult> {
		if (!this._signing) {
			throw new Error('Connect a wallet first');
		}
		const result = await this._signing.send(
			request.recipient.trim(),
			toCoins(request.amount, balance),
			request.memo,
		);
		return {
			hash: result.transactionHash,
			height: result.height,
			gasUsed: result.gasUsed.toString(),
		};
	}
}
