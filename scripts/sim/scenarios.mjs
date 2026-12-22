/**
 * The less common paths through a discussion, checked in the real site: a guest,
 * an opinion written for someone who then takes it over, a third person in a
 * public discussion, a changed answer, a proposal written by hand, and no AI.
 * No AI calls.
 *
 *   node scripts/sim/dev.mjs            # in another terminal
 *   node scripts/sim/scenarios.mjs
 */
import { strict as assert } from 'node:assert';
import { chromium } from 'playwright';

const SITE = `http://localhost:${process.env.SIM_SITE_PORT ?? '5178'}`;
const browser = await chromium.launch();
const errors = [];

async function visitor(cookies = {}, options = {}) {
	const context = await browser.newContext({ locale: 'he-IL', ...options });
	await context.addCookies(
		Object.entries(cookies).map(([name, value]) => ({
			name,
			value: encodeURIComponent(value),
			url: SITE
		}))
	);
	await context.route(/\/api\/(agree|needs|clauses)$/, (route) =>
		route.fulfill({ json: { available: false, reason: 'no_key' } })
	);
	const page = await context.newPage();
	page.on('pageerror', (e) => errors.push(e.message));
	return page;
}
const account = (id, un) => ({ jwt: 'sim', id, un, email: `u${id}@sim.test` });
const signer = (fpval, un) => ({ fpval, un, email: `s${fpval}@sim.test` });
const button = (page, name) => page.getByRole('button', { name });
const open = (page, path) => page.goto(SITE + path, { waitUntil: 'networkidle' });

async function fill(scope, { heading, happens = '', must, flexible = '' }) {
	if (heading) await scope.getByLabel('מה אתם רוצים').fill(heading);
	await scope.getByLabel('מה קורה לכם היום').fill(happens);
	await scope.getByLabel('מה חייב להתקיים').fill(must);
	await scope.getByLabel('מה לא משנה לכם').fill(flexible);
}
async function save(page) {
	await button(page.getByRole('dialog'), 'שמירה').click();
	await page.getByRole('dialog').waitFor({ state: 'hidden' });
}
const done = (name) => console.log(`✓ ${name}`);

// Between particular people, with the other side's opinion written for them.
const rina = await visitor(account('1', 'רינה'));
await open(rina, '/negotiation/new');
await rina.getByLabel('נושא הדיון').fill('כלב בבניין');
await rina.getByPlaceholder('מה אתם רוצים, במשפט אחד').first().fill('שיהיה מותר לגדל כלב');
await fill(rina, { must: 'להשאיר את הכלב איתי.' });
await button(rina, 'לכתוב גם מה אחרים אמרו').click();
await button(rina, 'הוספת אדם').click();
await rina.getByPlaceholder('שם', { exact: true }).fill('משה');
await rina.getByPlaceholder('מה הצד הזה רוצה').fill('בלי כלבים בבניין');
await button(rina, 'צור דיון').click();
const invite = rina.getByLabel('קישור הזמנה');
await invite.waitFor();
assert.match(await rina.locator('main').innerText(), /מחכים לתשובות של משה/);
const link = new URL(await invite.inputValue());
const path = link.pathname;
/** How everyone but Rina gets in. */
const linked = (p = path) => p + link.search;
done('an opinion can be written for someone who is not here yet');

const guest = await visitor();
await open(guest, linked());
assert.match(await guest.locator('main').innerText(), /כדי להשתתף חותמים על ההסכמה/);
assert.equal(await button(guest, 'גם לי זה חשוב').count(), 0);
done('a guest reads, and is shown how to take part');

const moshe = await visitor(signer('50', 'משה כהן'));
await open(moshe, linked());
await button(moshe, 'זו הדעה שלי').click();
const dialog = moshe.getByRole('dialog');
assert.equal(await dialog.getByLabel('מה אתם רוצים').inputValue(), 'בלי כלבים בבניין');
await fill(dialog, {
	heading: 'שלא אשמע נביחות בלילה',
	must: 'לישון מ-22:00 בלי נביחות.',
	flexible: 'אם יש כלב או אין.'
});
await save(moshe);
const text = await moshe.locator('main').innerText();
assert.match(text, /משה כהן/);
assert.match(text, /שלא אשמע נביחות בלילה/);
assert.doesNotMatch(text, /בלי כלבים בבניין/);
assert.match(text, /כולם סיפרו מה חשוב להם/);
done('he takes it over in his own words, and becomes a participant');

const third = await visitor(signer('51', 'לאה'));
await open(third, linked());
await button(third, 'גם לי זה חשוב').last().click();
await third.getByText('חשוב לעוד אדם אחד').waitFor();
await button(third, 'סימנתם שגם לכם זה חשוב').waitFor();
await third.reload({ waitUntil: 'networkidle' });
assert.equal(await button(third, 'סימנתם שגם לכם זה חשוב').count(), 1);
done('a third person marks a need as theirs too, once');

await open(rina, path);
await button(rina, 'עדכון התשובות שלי').click();
await fill(rina.getByRole('dialog'), {
	must: 'להשאיר את הכלב איתי, גם בסופי שבוע.',
	flexible: 'איפה הכלב ישן.'
});
await save(rina);
assert.match(await rina.locator('main').innerText(), /גם בסופי שבוע/);
assert.equal(await rina.getByText('שיהיה מותר לגדל כלב').count(), 1);
done('answers can be updated, without a second opinion appearing');

await button(rina, 'חיפוש ההסכמה').click();
await rina.getByText('ה-AI לא זמין כרגע').waitFor();
await button(rina, 'יש לי הצעה משלי').click();
await rina.getByLabel('כותרת').fill('הכלב נשאר, הלילה שקט');
await rina.getByLabel('הסעיפים').fill('- הכלב ישן בחדר הפנימי\n- אילוף נגד נביחות עד סוף החודש');
await button(rina, 'הוספת ההצעה').click();
await rina.locator('#proposal').waitFor();
assert.equal(await rina.locator('#proposal ol > li').count(), 2);
assert.match(await rina.locator('#proposal').innerText(), /נכתבה ביד/);
done('without the AI, people write the proposal themselves');

const early = await rina.goto(`${SITE}${path}/agreement`, { waitUntil: 'networkidle' });
assert.equal(early.status(), 200);
await rina.getByText('עוד אין כאן הסכמה').waitFor();
await open(rina, path);
await button(rina, 'כן, לא ויתרתי').click();
await rina.getByText('מחכים לתשובה של משה כהן').waitFor();
await open(moshe, linked());
await button(moshe, 'כן, לא ויתרתי').click();
await moshe.getByText('הגעתם להסכמה').waitFor();
await open(rina, `${path}/agreement`);
await button(rina, 'העתקת ההסכמה').waitFor();
done('the agreement page appears only once everyone said yes');

// An open discussion, from the form on, without the AI.
const opener = await visitor(account('2', 'אביב'));
await open(opener, '/negotiation/new');
await opener.getByLabel('נושא הדיון').fill('גינה קהילתית');
await opener.getByPlaceholder('מה אתם רוצים, במשפט אחד').first().fill('להפוך את המגרש הריק לגינה');
await fill(opener, { must: 'מקום ירוק ליד הבית' });
await opener.getByText('פתוח לכל מי שיש לו את הקישור').click();
assert.equal(await button(opener, 'לכתוב גם מה אחרים אמרו').count(), 0);
await button(opener, 'צור דיון').click();
await opener.getByText('זה מה שהבנו').waitFor();
assert.equal(await opener.locator('form textarea').inputValue(), 'מקום ירוק ליד הבית');
await button(opener, 'זה מה שחשוב לי').click();
await opener.getByLabel('קישור הזמנה').waitFor();
const openLink = await opener.getByLabel('קישור הזמנה').inputValue();
const passer = await visitor();
await passer.goto(openLink, { waitUntil: 'networkidle' });
assert.match(await passer.locator('main').innerText(), /מקום ירוק ליד הבית/);
assert.equal(await button(passer, 'גם לי זה חשוב').count(), 0);
const neighbour = await visitor(signer('52', 'דורית'));
await neighbour.goto(openLink, { waitUntil: 'networkidle' });
await button(neighbour, 'מקום ירוק ליד הבית').click();
await neighbour.locator('form textarea').fill('שלא יהיו שם יתושים');
await button(neighbour, 'זה מה שחשוב לי').click();
await button(neighbour, 'חיפוש סעיפים').click();
await neighbour.getByText('ה-AI לא זמין כרגע').waitFor();
await button(neighbour, 'יש לי הצעה לסעיף').click();
await neighbour.getByLabel('מה הסעיף').fill('בגינה לא יהיו בריכות מים');
await button(neighbour, 'הוספת הסעיף').click();
await button(neighbour, 'מתאים לי').click();
await open(opener, new URL(openLink).pathname);
await button(opener, 'מתאים לי').click();
await opener.getByText('מוסכם עד עכשיו').waitFor();
await opener.getByRole('button', { name: /מקום ירוק ליד הבית · 2 אנשים/ }).click();
await opener.getByText('חשוב בכל הקבוצות · 2 אנשים').waitFor();
done('an open discussion works from the form to an agreed clause, even without the AI');

// Every language, on a phone.
for (const lang of ['he', 'en', 'ar', 'ru']) {
	const phone = await visitor(signer('51', 'לאה'), { viewport: { width: 375, height: 812 } });
	for (const p of [
		linked(),
		linked(`${path}/agreement`),
		'/',
		'/examples',
		'/examples/court',
		'/examples/public'
	]) {
		await open(phone, `${p}${p.includes('?') ? '&' : '?'}lang=${lang}`);
		const { overflow, raw } = await phone.evaluate(() => ({
			overflow: document.documentElement.scrollWidth - window.innerWidth,
			raw: document.body.innerText.match(/\b(thread|new|home|examples|discussion)\.[a-z]\w+/gi)
		}));
		assert.ok(overflow <= 0, `${p} is ${overflow}px too wide in ${lang}`);
		assert.equal(raw, null, `${p} shows a raw key in ${lang}: ${raw}`);
	}
	await open(phone, `${linked()}&lang=${lang}`);
	await phone.screenshot({ path: `scripts/sim/out/phone-${lang}.png` });
	await phone.context().close();
}
done('fits a phone in all four languages');

await browser.close();
assert.deepEqual(errors, []);
console.log('\nAll good.');
