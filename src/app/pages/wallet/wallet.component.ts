import { isPlatformBrowser } from '@angular/common';
import {
	Component,
	PLATFORM_ID,
	afterNextRender,
	computed,
	effect,
	inject,
	signal,
} from '@angular/core';
import { FormField, form, maxLength, submit, validate } from '@angular/forms/signals';
import { environment } from '../../../environments/environment';
import { ChainApi } from '../../feature/chain/chain.api';
import { ChainClientService } from '../../feature/chain/chain-client.service';
import { chainJson, network } from '../../feature/chain/chain.data';
import type {
	BalanceView,
	NodeStatus,
	SendRequest,
	SendResult,
} from '../../feature/chain/chain.interface';
import { amountError, recipientError, shortAddress, txUrl } from '../../feature/chain/chain.utils';
import { WalletService, errorText } from '../../feature/chain/wallet.service';
import { TrPipe } from '../../shared/translate/tr.pipe';

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

@Component({
	selector: 'app-wallet',
	imports: [FormField, TrPipe],
	templateUrl: './wallet.component.html',
})
export class WalletComponent {
	protected readonly wallet = inject(WalletService);
	private readonly _client = inject(ChainClientService);
	private readonly _api = inject(ChainApi);
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

	protected readonly chain = this._client.chain;
	protected readonly chainJson = chainJson;
	protected readonly network = network;
	protected readonly shortAddress = shortAddress;

	protected readonly nodeStatus = signal<NodeStatus | null>(null);
	protected readonly nodeState = signal<LoadState>('idle');

	/** An address looked up without a wallet; the connected account wins. */
	private readonly _lookupAddress = signal<string | null>(null);
	protected readonly viewedAddress = computed(
		() => this.wallet.account()?.address ?? this._lookupAddress(),
	);
	protected readonly balances = signal<BalanceView[]>([]);
	protected readonly balancesState = signal<LoadState>('idle');
	protected readonly balancesError = signal<string | null>(null);

	protected readonly lookupModel = signal({ address: '' });
	protected readonly lookupForm = form(this.lookupModel, (path) => {
		validate(path.address, ({ value }) =>
			this._error('address', recipientError(value(), this.chain.prefix)),
		);
	});

	protected readonly sendModel = signal<SendRequest>({
		recipient: '',
		denom: this.chain.coin.base,
		amount: '',
		memo: '',
	});
	protected readonly sendForm = form(this.sendModel, (path) => {
		validate(path.recipient, ({ value }) =>
			this._error('recipient', recipientError(value(), this.chain.prefix)),
		);
		validate(path.amount, ({ value, valueOf }) =>
			this._error('amount', amountError(value(), this._balanceOf(valueOf(path.denom)))),
		);
		maxLength(path.memo, 256, { message: 'The memo is too long' });
	});
	protected readonly selectedBalance = computed(() => this._balanceOf(this.sendModel().denom));
	protected readonly sending = signal(false);
	protected readonly sendResult = signal<(SendResult & { url: string }) | null>(null);
	protected readonly sendError = signal<string | null>(null);

	constructor() {
		afterNextRender(() => {
			void this.loadNodeStatus();
			void this.wallet.restore();
		});

		effect(() => {
			const address = this.viewedAddress();
			if (!this._isBrowser) {
				return;
			}
			if (address) {
				void this.loadBalances(address);
			} else {
				this.balances.set([]);
				this.balancesState.set('idle');
			}
		});
	}

	protected async loadNodeStatus() {
		this.nodeState.set('loading');
		try {
			this.nodeStatus.set(await this._api.nodeStatus());
			this.nodeState.set('ready');
		} catch {
			this.nodeState.set('error');
		}
	}

	protected async loadBalances(address = this.viewedAddress()) {
		if (!address) {
			return;
		}
		this.balancesState.set('loading');
		this.balancesError.set(null);
		try {
			const balances = await this._client.balances(address);
			if (address !== this.viewedAddress()) {
				return;
			}
			this.balances.set(balances);
			this.balancesState.set('ready');
		} catch (error) {
			this.balancesError.set(errorText(error));
			this.balancesState.set('error');
		}
	}

	protected async connect() {
		this._lookupAddress.set(null);
		await this.wallet.connect();
	}

	protected disconnect() {
		this.wallet.disconnect();
		this.sendResult.set(null);
		this.sendError.set(null);
	}

	protected lookup(event: Event) {
		event.preventDefault();
		void submit(this.lookupForm, async () => {
			this._lookupAddress.set(this.lookupModel().address.trim());
		});
	}

	protected send(event: Event) {
		event.preventDefault();
		void submit(this.sendForm, async () => {
			const request = this.sendModel();
			const balance = this._balanceOf(request.denom);
			if (!balance) {
				return;
			}
			this.sending.set(true);
			this.sendError.set(null);
			this.sendResult.set(null);
			try {
				const result = await this._client.send(request, balance);
				this.sendResult.set({
					...result,
					url: txUrl(result.hash, environment, this.chain.rpc),
				});
				this.sendModel.update((model) => ({ ...model, amount: '', memo: '' }));
				this.sendForm.amount().reset();
				await this.loadBalances();
			} catch (error) {
				this.sendError.set(errorText(error));
			} finally {
				this.sending.set(false);
			}
		});
	}

	protected async copyAddress(address: string) {
		try {
			await navigator.clipboard.writeText(address);
		} catch {
			// Clipboard access denied: the address stays visible to copy by hand.
		}
	}

	private _balanceOf(denom: string): BalanceView | undefined {
		return this.balances().find((balance) => balance.denom === denom);
	}

	private _error(kind: string, message: string | null) {
		return message ? { kind, message } : null;
	}
}
