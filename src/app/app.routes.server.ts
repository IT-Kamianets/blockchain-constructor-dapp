import { RenderMode, ServerRoute } from '@angular/ssr';

/** Every page is prerendered to static HTML; the wallet and the chain connect in the browser. */
export const serverRoutes: ServerRoute[] = [
	{
		path: '**',
		renderMode: RenderMode.Prerender,
	},
];
