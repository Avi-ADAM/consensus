/**
 * Two people reach an agreement in the real site, each in their own browser:
 * Noa has an account, Itai only signed the agreement. Nothing is mocked but the
 * main server, so a passing run means the whole flow works.
 *
 *   node scripts/sim/dev.mjs                        # in another terminal
 *   node scripts/sim/walkthrough.mjs                # one or two real AI calls
 *   node scripts/sim/walkthrough.mjs --replay       # the AI's saved answers, no calls
 *   node scripts/sim/walkthrough.mjs --replay --film  # phone-size pictures for promo/
 *
 * Screenshots go to scripts/sim/out (not in git), the film's to promo/public.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const PORT = process.env.SIM_SITE_PORT ?? '5178';
const film = process.argv.includes('--film');
const replay = process.argv.includes('--replay');
const SAVED = resolve('scripts/sim/results/walkthrough-ai.json');
const OUT = resolve('scripts/sim/out');
const FILM = resolve('promo/public');

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
if (film) await mkdir(FILM, { recursive: true });

const saved = replay ? JSON.parse(await readFile(SAVED, 'utf8')) : [];
const answers = [];
let asked = 0;

const browser = await chromium.launch();
const SITE = `http://localhost:${PORT}`;

async function person(who, cookies) {
	const context = await browser.newContext({
		viewport: film ? { width: 390, height: 844 } : { width: 1100, height: 900 },
		deviceScaleFactor: film ? 2.5 : 1,
		locale: 'he-IL'
	});
	await context.addCookies(
		Object.entries(cookies).map(([name, value]) => ({
			name,
			value: encodeURIComponent(value),
			url: SITE
		}))
	);
	await context.route('**/api/agree', async (route) => {
		if (replay) {
			await route.fulfill({ json: saved[asked++] });
			return;
		}
		const response = await route.fetch({ timeout: 90_000 });
		answers.push(await response.json());
		await route.fulfill({ response });
	});
	const page = await context.newPage();
	page.on('pageerror', (e) => problems.push(`${who}: ${e.message}`));
	page.on('response', (r) => {
		if (r.status() >= 400) problems.push(`${who}: ${r.status()} ${r.url()}`);
	});
	return { page, context };
}

const problems = [];
let shot = 0;
const snap = (page, name) =>
	page.screenshot({
		path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png`,
		fullPage: true
	});

/** A picture of one part of the page for the film, without the floating bars. */
async function still(page, selector, name) {
	if (!film) return;
	await page.addStyleTag({ content: '.lang-switcher, header.sticky { display: none !important }' });
	await page.mouse.move(0, 0);
	await page
		.locator(selector)
		.first()
		.screenshot({ path: `${FILM}/${name}.png` });
}

async function write(locator, text) {
	await locator.scrollIntoViewIfNeeded();
	await locator.click();
	await locator.fill(text);
}
async function press(locator) {
	await locator.scrollIntoViewIfNeeded();
	await locator.click();
}
const step = (name) => console.log(`✓ ${name}`);

const noa = await person('noa', { jwt: 'sim', id: '1', un: 'נועה', email: 'noa@sim.test' });
const itai = await person('itai', { fpval: '77', un: 'איתי', email: 'itai@sim.test' });

// Noa opens the discussion.
await noa.page.goto(`${SITE}/negotiation/new`, { waitUntil: 'networkidle' });
const field = (page, label) => page.getByLabel(label);
await write(field(noa.page, 'נושא הדיון'), 'חימום בדירה המשותפת');
await write(
	noa.page.getByPlaceholder('מה אתם רוצים, במשפט אחד').first(),
	'שהחימום יעבוד כל הלילה על 24 מעלות'
);
await write(
	field(noa.page, 'מה קורה לכם היום'),
	'החדר שלי צפוני והחלון לא נסגר עד הסוף. בשבוע שעבר ישנתי עם מעיל.'
);
await write(field(noa.page, 'מה חייב להתקיים'), 'לישון בלי לקפוא, ובלי לבקש רשות בכל פעם.');
await write(
	field(noa.page, 'מה לא משנה לכם'),
	'כמה חם בסלון או אצל איתי. על חימום שרק אני משתמשת בו אשלם לבד.'
);
await snap(noa.page, 'noa-new');
await noa.page.locator('h1').click();
await still(noa.page, 'section.rounded-2xl', 'questions');
await press(noa.page.getByRole('button', { name: 'צור דיון' }));
const invite = noa.page.getByLabel('קישור הזמנה');
await invite.waitFor();
const link = await invite.inputValue();
await snap(noa.page, 'noa-invite');
await still(noa.page, 'section.rounded-3xl', 'invite');
step('Noa opened a private discussion and got an invite link');

// Itai comes in through the link and answers.
await itai.page.goto(link, { waitUntil: 'networkidle' });
await snap(itai.page, 'itai-arrives');
await press(itai.page.getByRole('button', { name: 'הוספת הדעה שלי' }));
const form = itai.page.getByRole('dialog');
await write(field(form, 'מה אתם רוצים'), 'לכבות את החימום בלילה');
await write(field(form, 'מה קורה לכם היום'), 'אני מתעורר עם כאב ראש כשהחדר שלי חם ויבש.');
await write(field(form, 'מה חייב להתקיים'), 'שהחדר שלי יהיה קריר בלילה.');
await write(field(form, 'מה לא משנה לכם'), 'מה נועה עושה בחדר שלה.');
await snap(itai.page, 'itai-form');
await press(form.getByRole('button', { name: 'שמירה' }));
await form.waitFor({ state: 'hidden' });
step('Itai joined with a signature only, through the link');

// Itai asks for the agreement.
await press(itai.page.getByRole('button', { name: 'חיפוש ההסכמה' }));
await itai.page.locator('#proposal').waitFor({ timeout: 90_000 });
await itai.page.locator('#proposal').scrollIntoViewIfNeeded();
await snap(itai.page, 'itai-proposal');
await still(itai.page, 'section[aria-labelledby=people-title]', 'people');
await still(itai.page, '#proposal', 'proposal-1');
step('A first proposal is up');

// The bill never came up: something is missing for him.
await press(itai.page.getByRole('button', { name: 'משהו חסר לי' }));
await write(
	itai.page.getByLabel('מה חסר לכם?'),
	'לא כתבתי על הכסף. החשבון האחרון קפץ ב-400 שקל, ואני לא יכול לשלם יותר מ-250 בחודש.'
);
await press(itai.page.getByRole('button', { name: 'שליחה', exact: true }));
await itai.page.getByRole('button', { name: 'הצעה מתוקנת' }).waitFor();
await snap(itai.page, 'itai-missing');
await still(itai.page, '#proposal', 'missing');
step('Itai said what is missing');

// Noa sees it and asks for a correction.
await noa.page.reload({ waitUntil: 'networkidle' });
await press(noa.page.getByRole('button', { name: 'הצעה מתוקנת' }));
await noa.page.getByText('סבב 2').first().waitFor({ timeout: 90_000 });
await noa.page.locator('#proposal').scrollIntoViewIfNeeded();
await snap(noa.page, 'noa-second-proposal');
await still(noa.page, '#proposal', 'proposal-2');
step('The corrected proposal is up');

// Both say yes.
const YES = 'כן, לא ויתרתי על כלום';
await press(noa.page.getByRole('button', { name: YES }));
await noa.page.getByText('אמרתם כן').waitFor();
await snap(noa.page, 'noa-said-yes');
await itai.page.reload({ waitUntil: 'networkidle' });
await press(itai.page.getByRole('button', { name: YES }));
await itai.page.getByText('הגעתם להסכמה').waitFor();
step('Both said yes');
await press(itai.page.getByRole('link', { name: 'לדף ההסכמה' }));
await itai.page.getByRole('button', { name: 'העתקת ההסכמה' }).waitFor();
await snap(itai.page, 'agreement');
await still(itai.page, 'main', 'agreement');
step('The agreement page shows it');

// A stranger who only knows the number gets nowhere.
const stranger = await person('dan', { fpval: '99', un: 'דן', email: 'dan@sim.test' });
const id = new URL(link).pathname.split('/').at(-1);
const known = problems.length;
const response = await stranger.page.goto(`${SITE}/negotiation/${id}`);
if (response.status() !== 404) problems.push(`a stranger opened the private discussion by number`);
else problems.length = known;
const blocked = await stranger.page.evaluate(async (negotiationId) => {
	const res = await fetch('/api/send', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			data: { queId: '41CreatePosition', arg: { negotiationId, heading: 'x' } }
		})
	});
	return res.status;
}, id);
if (blocked === 403) problems.length = known;
else problems.push(`a stranger could post into the private discussion (${blocked})`);
step('A stranger cannot read or write it by number');

await Promise.all([noa, itai, stranger].map((p) => p.context.close()));
await browser.close();
if (!replay) await writeFile(SAVED, JSON.stringify(answers, null, 2) + '\n');
if (problems.length > 0) {
	console.error(`\nProblems:\n${problems.map((p) => `- ${p}`).join('\n')}`);
	process.exit(1);
}
console.log(`\nAll good. See ${OUT}`);
