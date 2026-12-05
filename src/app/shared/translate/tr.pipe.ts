import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@wawjs/ngx-translate';

/**
 * Translates a string through the app dictionary (src/i18n). The English text is the key.
 * Impure on purpose: it reads a signal, so it must re-run when the language changes.
 */
@Pipe({ name: 'tr', pure: false })
export class TrPipe implements PipeTransform {
	private readonly _translateService = inject(TranslateService);

	transform(text: string | null | undefined): string {
		return text ? this._translateService.translate(text)() : '';
	}
}
