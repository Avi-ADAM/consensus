/**
 * Element tree → PNG for the discussion share card (same pipeline as the main
 * site: satori lays out and turns every glyph into a path, resvg rasterises —
 * so no system fonts are needed on Vercel). Both load lazily: resvg is a
 * native module and only a card request should pay for it.
 */
import type { OgNode } from './card';
import { OG_HEIGHT, OG_WIDTH } from './card';
import { ogFonts } from './fonts';

export async function renderCardPng(tree: OgNode): Promise<Buffer> {
	const { default: satori } = await import('satori');
	type SatoriArgs = Parameters<typeof satori>;
	const svg = await satori(tree as unknown as SatoriArgs[0], {
		width: OG_WIDTH,
		height: OG_HEIGHT,
		fonts: ogFonts() as unknown as SatoriArgs[1]['fonts']
	});
	const { Resvg } = await import('@resvg/resvg-js');
	const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } }).render().asPng();
	return Buffer.from(png);
}
