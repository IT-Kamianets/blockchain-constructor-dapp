import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
	DestroyRef,
	InjectionToken,
	PLATFORM_ID,
	Service,
	computed,
	inject,
	signal,
} from '@angular/core';
import { walletChainInfo } from '@wawjs/blockchain-client';
import { ChainClientService } from './chain-client.service';
import type { KeplrWallet, WalletAccount, WalletStatus } from './chain.interface';

/** Reads the browser wallet (`window.keplr`) when it is needed; replaced by a mock in tests. */
export const KEPLR = new InjectionToken<() => KeplrWallet | undefined>('KEPLR', {
	providedIn: 'root',
	factory: () => {
		const view = inject(DOCUMENT).defaultView as (Window & { keplr?: KeplrWallet }) | null;
		return () => view?.keplr;
	},
});

/** Keplr fires this on window when the user switches the account (or the Ledger) in the wallet. */
export const KEPLR_ACCOUNT_EVENT = 'keplr_keystorechange';

const REMEMBER_KEY = 'wallet.connected';

/**
 * The browser wallet (Keplr): adds the chain to it, connects, follows account changes and hands
 * its signer to ChainClientService. The wallet keeps the keys and asks the user to approve every
 * transaction; this app never sees a mnemonic or a private key.
 */
@Service()
export class WalletService {
	private readonly _client = inject(ChainClientService);
	private readonly _keplr = inject(KEPLR);
	private readonly _view = inject(DOCUMENT).defaultView;
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	readonly status = signal<WalletStatus>('disconnected');
	readonly account = signal<WalletAccount | null>(null);
	/** The last error, as a translation key or the wallet's own message. */
	readonly error = signal<string | null>(null);
	readonly connected = computed(() => this.status() === 'connected');

	constructor() {
		if (this._isBrowser && this._view) {
			const onAccountChange = () => void this._onAccountChange();
			this._view.addEventListener(KEPLR_ACCOUNT_EVENT, onAccountChange);
			inject(DestroyRef).onDestroy(() =>
				this._view?.removeEventListener(KEPLR_ACCOUNT_EVENT, onAccountChange),
			);
		}
	}

	/** True when a Keplr-compatible wallet is installed in this browser. */
	isAvailable(): boolean {
		return this._isBrowser && !!this._keplr();
	}

	/**
	 * Suggests the chain to the wallet (the user approves adding it once), asks for access and
	 * connects the account. Resolves to false when it did not connect; `error` says why.
	 */
	async connect(): Promise<boolean> {
		const keplr = this._isBrowser ? this._keplr() : undefined;
		if (!keplr) {
			this.error.set('Keplr is not installed in this browser');
			return false;
		}

		this.status.set('connecting');
		this.error.set(null);
		const chain = this._client.chain;
		try {
			await keplr.experimentalSuggestChain(walletChainInfo(chain));
			await keplr.enable(chain.chainId);
			await this._loadAccount(keplr);
			this.status.set('connected');
			this._remember(true);
			return true;
		} catch (error) {
			this._reset();
			this.error.set(errorText(error));
			return false;
		}
	}

	/** Forgets the account in this app. The chain stays added in the wallet. */
	disconnect(): void {
		this._reset();
		this.error.set(null);
		this._remember(false);
	}

	/** Connects again after a reload when the user had connected before. */
	async restore(): Promise<void> {
		if (this.status() === 'disconnected' && this._remembered() && this.isAvailable()) {
			await this.connect();
		}
	}

	private async _onAccountChange(): Promise<void> {
		const keplr = this._keplr();
		if (this.status() !== 'connected' || !keplr) {
			return;
		}
		try {
			await this._loadAccount(keplr);
		} catch (error) {
			this._reset();
			this.error.set(errorText(error));
		}
	}

	private async _loadAccount(keplr: KeplrWallet): Promise<void> {
		const chainId = this._client.chain.chainId;
		const key = await keplr.getKey(chainId);
		// getOfflineSignerAuto signs SIGN_MODE_DIRECT, or Amino JSON for a Ledger.
		await this._client.useSigner(await keplr.getOfflineSignerAuto(chainId));
		this.account.set({
			address: key.bech32Address,
			name: key.name,
			isLedger: key.isNanoLedger,
		});
	}

	private _reset(): void {
		this._client.clearSigner();
		this.account.set(null);
		this.status.set('disconnected');
	}

	private _remember(connected: boolean): void {
		try {
			if (connected) {
				this._view?.localStorage.setItem(REMEMBER_KEY, '1');
			} else {
				this._view?.localStorage.removeItem(REMEMBER_KEY);
			}
		} catch {
			// Storage is blocked (private window, some webviews): the user connects again next time.
		}
	}

	private _remembered(): boolean {
		try {
			return this._view?.localStorage.getItem(REMEMBER_KEY) === '1';
		} catch {
			return false;
		}
	}
}

/** A readable message from what a wallet or the client threw. */
export function errorText(error: unknown): string {
	if (error instanceof Error && error.message) {
		return error.message;
	}
	return typeof error === 'string' && error ? error : 'Something went wrong';
}
