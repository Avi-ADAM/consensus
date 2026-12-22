/**
 * The bridge from the main app, end to end: a proposal with a price and a date
 * becomes a discussion, both members say what matters, and the agreed values
 * come back for the main app's vote. One real AI call.
 *
 *   node scripts/sim/dev.mjs            # in another terminal
 *   node scripts/sim/bridge-check.mjs
 */
import { chromium } from 'playwright';

const SITE = `http://localhost:${process.env.SIM_SITE_PORT ?? '5178'}`;
const payload = {
	v: 1,
	sourceType: 'pmash',
	sourceId: '7',
	title: 'השכרת מקרן',
	projectName: 'קולנוע שכונתי',
	returnUrl: 'https://www.1lev1.com/lev',
	fields: [
		{ key: 'price', label: 'מחיר', kind: 'number', original: 1000, proposed: 600, unit: '₪' },
		{
			key: 'when',
			label: 'תנאי שימוש',
			kind: 'text',
			original: 'רק בסופי שבוע',
			proposed: 'בכל יום'
		}
	]
};
const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');

const browser = await chromium.launch();
async function member(id, name) {
	const context = await browser.newContext({ locale: 'he-IL' });
	await context.addCookies(
		Object.entries({ jwt: 'sim', id, un: name, email: `m${id}@sim.test` }).map(([k, v]) => ({
			name: k,
			value: encodeURIComponent(v),
			url: SITE
		}))
	);
	const page = await context.newPage();
	page.on('pageerror', (e) => console.error(`${name}: ${e.message}`));
	return page;
}
async function answer(page, [heading, happens, must, flexible]) {
	await page.getByRole('button', { name: 'הוספת הדעה שלי' }).click();
	const form = page.getByRole('dialog');
	await form.getByLabel('מה אתם רוצים').fill(heading);
	await form.getByLabel('מה קורה לכם היום').fill(happens);
	await form.getByLabel('מה חייב להתקיים').fill(must);
	await form.getByLabel('מה לא משנה לכם').fill(flexible);
	await form.getByRole('button', { name: 'שמירה' }).click();
	await form.waitFor({ state: 'hidden' });
}

const owner = await member('1', 'גיל');
await owner.goto(`${SITE}/negotiation/bridge?d=${encoded}`, {
	waitUntil: 'networkidle'
});
await owner.getByRole('button', { name: 'פתיחת דיון גישור' }).click();
await owner.getByRole('button', { name: 'הוספת הדעה שלי' }).waitFor();
const link = await owner.evaluate(async () => {
	const id = location.pathname.split('/').at(-1);
	const res = await fetch('/api/send', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ data: { queId: '39GetNegotiation', arg: { id } } })
	});
	const token = (await res.json()).data.negotiation.data.attributes.shareToken;
	return `/negotiation/${id}?token=${token}`;
});
await answer(owner, [
	'1000 שקל, רק בסופי שבוע',
	'באמצע השבוע אני צריך את המקרן להרצאות בשעות הבוקר.',
	'1000 שקל בחודש לפחות, כי זה מה שעולה לי הביטוח והתחזוקה. ושהמקרן יהיה אצלי בבקרים של ימי חול.',
	'שישתמשו בו בערבים, בכל יום.'
]);
const renter = await member('2', 'שירה');
await renter.goto(SITE + link, { waitUntil: 'networkidle' });
await answer(renter, [
	'600 שקל, בכל יום',
	'ההקרנות שלנו הן בימי שלישי בערב.',
	'שהמקרן יהיה אצלנו בכל יום שלישי בערב.',
	'המחיר, עד 1100 שקל. ומי מביא ומחזיר את המקרן.'
]);
await renter.getByRole('button', { name: 'חיפוש ההסכמה' }).click();
await renter.locator('#proposal').waitFor({ timeout: 90_000 });
await renter.waitForLoadState('networkidle');
console.log(await renter.locator('#proposal').innerText());
await renter.getByRole('button', { name: 'סיכום ההסכמה' }).click();
console.log('\n--- goes back to the main app ---');
console.log(
	await renter.locator('main > div > div').filter({ hasText: 'דיון גישור על' }).first().innerText()
);
await renter.screenshot({ path: 'scripts/sim/out/bridge.png', fullPage: true });
await browser.close();
