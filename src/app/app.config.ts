import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideNgxCore } from '@wawjs/ngx-core';
import { provideTranslate } from '@wawjs/ngx-translate';
import { provideNgxUi, provideStartup } from '@wawjs/ngx-ui';
import { environment } from '../environments/environment';
import uaTranslations from '../i18n/ua.json';
import { routes } from './app.routes';
import { chainJson } from './feature/chain/chain.data';

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideHttpClient(withFetch()),
		provideNgxCore({
			meta: {
				applyFromRoutes: true,
				useTitleSuffix: true,
				defaults: {
					title: `Гаманець ${chainJson.name}`,
					titleSuffix: ` | ${chainJson.name}`,
					description: `dApp мережі ${chainJson.name}: гаманець Keplr, баланси й перекази.`,
					robots: 'index, follow',
				},
			},
		}),
		provideNgxUi({
			mode: 'dark',
			roundedTokens: { radius: '0.5rem', radiusPill: '624.9375rem' },
		}),
		provideRouter(routes),
		provideClientHydration(withEventReplay()),
		provideTranslate({
			defaultLanguage: environment.defaultLanguage,
			languages: environment.languages,
			// Bundled so prerendered pages are already in the default language. English strings are
			// the keys, so English needs no dictionary.
			translations: { ua: uaTranslations, en: {} },
		}),
		// Startup screen: shown only when the saved language differs from the prerendered one (see
		// index.html), so a reload in English never shows the Ukrainian page first.
		provideStartup(),
	],
};
