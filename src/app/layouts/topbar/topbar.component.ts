import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService, TranslateService } from '@wawjs/ngx-translate';
import { ThemeService } from '@wawjs/ngx-ui';
import { environment } from '../../../environments/environment';
import { chainJson, network } from '../../feature/chain/chain.data';
import { TrPipe } from '../../shared/translate/tr.pipe';

@Component({
	selector: 'app-topbar',
	imports: [NgOptimizedImage, RouterLink, TrPipe],
	templateUrl: './topbar.component.html',
})
export class TopbarComponent {
	private readonly _translateService = inject(TranslateService);
	private readonly _themeService = inject(ThemeService);
	private readonly _languageService = inject(LanguageService);

	protected readonly chainName = chainJson.name;
	protected readonly network = network;
	protected readonly mode = computed(() => this._themeService.mode() ?? 'dark');
	protected readonly currentLanguage = computed(
		() =>
			environment.languages.find((item) => item.code === this._languageService.language()) ??
			environment.languages[0]!,
	);
	protected readonly nextLanguage = computed(() => {
		const languages = environment.languages;
		const index = languages.findIndex((item) => item.code === this.currentLanguage().code);
		return languages[(index + 1) % languages.length]!;
	});

	protected async switchLanguage() {
		await this._translateService.setLanguage(this.nextLanguage().code);
	}

	protected toggleMode() {
		this._themeService.setMode(this.mode() === 'dark' ? 'light' : 'dark');
	}
}
