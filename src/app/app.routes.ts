import { Routes } from '@angular/router';
import { chainJson } from './feature/chain/chain.data';

const notFoundRoute = {
	data: { meta: { title: 'Сторінку не знайдено', robots: 'noindex' } },
	loadComponent: () =>
		import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
};

export const routes: Routes = [
	{
		path: '',
		data: {
			meta: {
				title: `Гаманець ${chainJson.name}`,
				description: `Підключіть Keplr, перегляньте баланси та надішліть монети й токени в мережі ${chainJson.name}.`,
			},
		},
		loadComponent: () =>
			import('./pages/wallet/wallet.component').then((m) => m.WalletComponent),
	},
	// Prerendered to 404/index.html; the deploy workflow publishes it as 404.html for GitHub Pages.
	{ path: '404', ...notFoundRoute },
	{ path: '**', ...notFoundRoute },
];
