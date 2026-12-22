/**
 * Open discussions with many people, in the real site: the crowd is written
 * straight into the mock server, and then a few people take part in a browser.
 *
 *   node scripts/sim/dev.mjs                   # in another terminal
 *   node scripts/sim/public.mjs                # about four real AI calls
 *   node scripts/sim/public.mjs --replay       # the AI's saved answers, no calls
 */
import { strict as assert } from 'node:assert';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { PUBLIC_TOPICS } from './public-topics.mjs';

const SITE = `http://localhost:${process.env.SIM_SITE_PORT ?? '5178'}`;
const BACKEND = `http://127.0.0.1:${process.env.SIM_PORT ?? '5199'}/api/send`;
const SAVED = 'scripts/sim/results/public-ai.json';
const OUT = 'scripts/sim/out';
const replay = process.argv.includes('--replay');
await mkdir(OUT, { recursive: true });
const saved = replay ? JSON.parse(await readFile(SAVED, 'utf8')) : [];
const answers = [];

/** Write to the mock server as one of the crowd, like the site's own proxy does. */
let next = 1000;
const ids = new Map();
async function send(name, queId, arg) {
	if (!ids.has(name)) ids.set(name, String(next++));
	const identity = { type: 'charter', externalId: ids.get(name), name, email: null };
	const res = await fetch(BACKEND, {
		method: 'POST',
		body: JSON.stringify({ data: { queId, arg: { ...arg, __identity: identity } } })
	});
	return (await res.json()).data;
}
async function post(name, negotiationId, heading, aiMeta) {
	const out = await send(name, '41CreatePosition', {
		negotiationId,
		heading,
		description: '',
		location: 50,
		kind: aiMeta.type === 'clause' ? 'proposed_solution' : 'opinion',
		aiMeta: { ...aiMeta, by: { name } }
	});
	return out.createPosition.data.id;
}

async function gather(t) {
	const created = await send('פותח', '40CreateNegotiation', {
		topic: t.topic,
		visibility: 'local',
		isLocal: true,
		shareToken: `share-${t.id}-${Date.now()}`
	});
	const id = created.createNegotiation.data.id;
	const needIds = {};
	for (const [name, p] of Object.entries(t.people)) {
		if (p.opinion) {
			await post(name, id, p.opinion, {
				type: 'opinion',
				details: { happens: '', must: p.needs.map((n) => t.needs[n]).join('. '), flexible: '' }
			});
		}
		for (const n of p.needs) {
			if (needIds[n]) await send(name, '42UpdatePosition', { id: needIds[n], support: true });
			else needIds[n] = await post(name, id, t.needs[n], { type: 'need', text: t.needs[n] });
		}
	}
	return { id, needIds };
}

const browser = await chromium.launch();
const errors = [];
async function visitor(cookies, viewport = { width: 1100, height: 900 }) {
	const context = await browser.newContext({ locale: 'he-IL', viewport });
	await context.addCookies(
		Object.entries(cookies).map(([name, value]) => ({
			name,
			value: encodeURIComponent(value),
			url: SITE
		}))
	);
	await context.route(/\/api\/(needs|clauses)$/, async (route) => {
		// The answers name needs and clauses by id, and ids differ between runs: keep
		// what was asked about, and translate the ids by what they say.
		const asked = route.request().postDataJSON();
		const about = [...asked.needs, ...(asked.clauses ?? [])].map(({ id, text }) => ({ id, text }));
		if (replay) {
			const { asked: then, answer } = saved.shift();
			const now = (id) => {
				const { text } = then.find((x) => x.id === String(id)) ?? {};
				return about.find((x) => x.text === text)?.id ?? id;
			};
			const { data } = answer;
			data.same = data.same?.map(now);
			for (const c of data.clauses ?? []) {
				c.meets = c.meets.map(now);
				if (c.replaces) c.replaces = now(c.replaces);
			}
			return route.fulfill({ json: answer });
		}
		const response = await route.fetch({ timeout: 90_000 });
		answers.push({ asked: about, answer: await response.json() });
		await route.fulfill({ response });
	});
	const page = await context.newPage();
	page.on('pageerror', (e) => errors.push(e.message));
	return page;
}
const signer = (fpval, un) => ({ fpval, un, email: `s${fpval}@sim.test` });
const button = (page, name) => page.getByRole('button', { name });
const done = (name) => console.log(`✓ ${name}`);
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });

/* ── A tax discussion: join by marking, tell a story, agree piece by piece ── */

const tax = await gather(PUBLIC_TOPICS[0]);
const path = `/negotiation/${tax.id}`;
const hila = await visitor(signer('50', 'הילה'));
await hila.goto(SITE + path, { waitUntil: 'networkidle' });
assert.match(await hila.locator('main').innerText(), /מה מזה חשוב גם לכם/);
await button(hila, 'רחובות נקיים').first().click();
await button(hila, 'לדעת לאן הולך הכסף').first().click();
await button(hila, 'זה מה שחשוב לי').click();
await hila.getByRole('heading', { name: 'על מה מסכימים' }).waitFor();
assert.match(await hila.locator('main').innerText(), /משתתפים: 25/);
done('someone joins a crowd of 24 by marking what matters to them');

const omer = await visitor(signer('51', 'עומר'));
await omer.goto(SITE + path, { waitUntil: 'networkidle' });
await button(omer, 'לספר בהרחבה').click();
const form = omer.getByRole('dialog');
await form.getByLabel('מה אתם רוצים').fill('להקפיא את הארנונה עד שיסבירו מה עושים איתה');
await form
	.getByLabel('מה קורה לכם היום')
	.fill('קיבלתי חשבון גבוה ב-300 שקל בלי הסבר, והפח ליד הבית לא פונה שבועיים.');
await form.getByLabel('מה חייב להתקיים').fill('שאבין על מה אני משלם, ושמישהו יענה לי כשאני פונה.');
await form.getByLabel('מה לא משנה לכם').fill('מי ראש העיר.');
await button(form, 'שמירה').click();
await form.waitFor({ state: 'hidden' });
await button(omer, 'זה מה שחשוב לי').waitFor({ timeout: 90_000 });
const picked = await omer.locator('form button[aria-pressed=true]').allInnerTexts();
const added = await omer.locator('form textarea').inputValue();
console.log('   shared with others:', picked, '\n   new:', added.split('\n'));
await omer.locator('main').screenshot({ path: `${OUT}/public-sort.png` });
assert.ok(picked.length + added.length > 0);
await button(omer, 'זה מה שחשוב לי').click();
await button(omer, 'חיפוש סעיפים').waitFor();
done('someone tells what happened to them, and it is sorted into needs they confirm');

await button(omer, 'חיפוש סעיפים').click();
await omer.locator('#clauses li').first().waitFor({ timeout: 90_000 });
await omer.waitForLoadState('networkidle');
const clauses = await omer.locator('#clauses li > p:first-child').allInnerTexts();
for (const c of clauses) console.log('   clause:', c);
done('clauses are drafted from what connects the sides');

await button(omer, 'מתאים לי').first().click();
await omer.getByText('אמרתם שזה מתאים לכם').waitFor();
await hila.reload({ waitUntil: 'networkidle' });
await button(hila, 'מתאים לי').first().click();
await hila.getByText('מוסכם עד עכשיו').waitFor();
done('a clause that fits two people and hurts nobody is agreed so far');

const avner = await visitor(signer(ids.get('אבנר'), 'אבנר'));
await avner.goto(SITE + path, { waitUntil: 'networkidle' });
await button(avner, 'פוגע במה שחשוב לי').first().click();
await avner
	.getByLabel('במה זה פוגע')
	.fill('אין לי זמן ללכת לישיבות. אם זה מוסיף לעסק עבודה או תשלום, זה פוגע בי.');
await button(avner, 'שליחה').click();
await avner.getByText('עדיין פוגע במישהו').waitFor();
assert.equal(await avner.getByText('מוסכם עד עכשיו').count(), 0);
done('one person it goes against is enough to reopen it');

await button(avner, 'חיפוש סעיפים נוספים').or(button(avner, 'חיפוש סעיפים')).first().click();
await avner.getByText('סעיפים שהוחלפו').waitFor({ timeout: 90_000 });
await avner.waitForLoadState('networkidle');
for (const c of await avner.locator('#clauses li > p:first-child').allInnerTexts())
	console.log('   now:', c);
done('the clause is rewritten to solve what he wrote');

await avner.locator('[aria-pressed]', { hasText: 'לדעת לאן הולך הכסף' }).first().click();
await avner.waitForTimeout(700);
assert.match(await avner.locator('main').innerText(), /חשוב בכל הקבוצות|מחבר בין קבוצות/);
await shot(avner, 'public-arnona');

/* ── A mixed city: what connects two sides that differ on almost everything ── */

const city = await gather(PUBLIC_TOPICS[1]);
const maya = await visitor(signer('60', 'מאיה'));
await maya.goto(`${SITE}/negotiation/${city.id}`, { waitUntil: 'networkidle' });
await maya.waitForTimeout(700);
const list = await maya.getByRole('region', { name: 'כל מה שחשוב לאנשים' }).innerText();
console.log(
	'   connects:',
	list
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean)
		.join(' | ')
);
await shot(maya, 'public-city');
await button(maya, 'שהילדים שלי יהיו בטוחים ברחוב').first().click();
await button(maya, 'זה מה שחשוב לי').click();
await button(maya, 'חיפוש סעיפים').click();
await maya.locator('#clauses li').first().waitFor({ timeout: 90_000 });
await maya.waitForLoadState('networkidle');
for (const c of await maya.locator('#clauses li > p:first-child').allInnerTexts())
	console.log('   clause:', c);
done('two sides: what connects them is in the middle, and clauses start there');

for (const lang of ['he', 'en', 'ar', 'ru']) {
	const phone = await visitor(signer('60', 'מאיה'), { width: 375, height: 812 });
	await phone.goto(`${SITE}/negotiation/${city.id}?lang=${lang}`, { waitUntil: 'networkidle' });
	const { overflow, raw } = await phone.evaluate(() => ({
		overflow: document.documentElement.scrollWidth - window.innerWidth,
		raw: document.body.innerText.match(/\b(open|thread|new)\.[a-z]\w+/gi)
	}));
	assert.ok(overflow <= 0, `${overflow}px too wide in ${lang}`);
	assert.equal(raw, null, `raw keys in ${lang}: ${raw}`);
	await shot(phone, `public-phone-${lang}`);
	await phone.context().close();
}
done('fits a phone in all four languages');

await browser.close();
if (!replay) await writeFile(SAVED, JSON.stringify(answers, null, 2) + '\n');
assert.deepEqual(errors, []);
console.log('\nAll good.');
