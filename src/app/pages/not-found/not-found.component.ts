import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TrPipe } from '../../shared/translate/tr.pipe';

@Component({
	selector: 'app-not-found',
	imports: [RouterLink, TrPipe],
	template: `
		<section class="container-x py-16">
			<h1 class="ds-page-title">{{ 'Page not found' | tr }}</h1>
			<p class="ds-lead mt-4">{{ 'There is no page at this address.' | tr }}</p>
			<a class="ds-btn ds-btn-primary mt-8" routerLink="/">{{ 'Open the wallet' | tr }}</a>
		</section>
	`,
})
export class NotFoundComponent {}
