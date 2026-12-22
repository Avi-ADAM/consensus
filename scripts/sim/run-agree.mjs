/**
 * Runs the simulated disputes through the site's own instructions to the AI
 * (src/lib/server/agree.ts), without the site. For trying a change of wording.
 *
 *   node --env-file=.env scripts/sim/run-agree.mjs heating court > first.json
 *   node --env-file=.env scripts/sim/run-agree.mjs --after first.json objections.json > second.json
 *
 * objections.json: { "<dispute>": [{ "name": "...", "text": "..." }] }
 *
 * The Groq key allows 8,000 tokens a minute and 100 calls a day, so name the
 * disputes you need. The old flow's results are kept in results/; its code is in
 * git, before the discussion page was rebuilt around needs.
 */
import { build } from 'esbuild';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ANSWERS } from './answers.mjs';
import { DISPUTES } from './disputes.mjs';

const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
/** What one call may use, for spacing them inside the per-minute budget. */
const CALL_TOKENS = 5500;

const outfile = join(await mkdtemp(join(tmpdir(), 'consensus-sim-')), 'agree.mjs');
await build({
	entryPoints: [resolve('src/lib/server/agree.ts')],
	bundle: true,
	format: 'esm',
	platform: 'node',
	outfile,
	alias: { $lib: resolve('src/lib') },
	logLevel: 'error'
});
const { AGREE_SYSTEM, agreePrompt, readAgreeAnswer } = await import(pathToFileURL(outfile).href);

let waitMs = 0;
async function ask(input, tries = 3) {
	await new Promise((r) => setTimeout(r, waitMs));
	const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${process.env.GROQ_API_KEY}`
		},
		body: JSON.stringify({
			model: MODEL,
			...(MODEL.startsWith('openai/gpt-oss') ? { reasoning_effort: 'medium' } : {}),
			temperature: 0.3,
			max_tokens: 3500,
			response_format: { type: 'json_object' },
			messages: [
				{ role: 'system', content: AGREE_SYSTEM },
				{ role: 'user', content: agreePrompt(input) }
			]
		})
	});
	if (res.status === 429 && tries > 1) {
		waitMs = (Number(res.headers.get('retry-after')) || 5) * 1000 + 500;
		return ask(input, tries - 1);
	}
	if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 400)}`);
	const data = await res.json();
	const left = Number(res.headers.get('x-ratelimit-remaining-tokens') ?? 0);
	waitMs = Math.max(0, ((CALL_TOKENS - left) / 8000) * 60_000);
	console.error(
		`  tokens: ${data.usage?.total_tokens}, calls left today: ${res.headers.get('x-ratelimit-remaining-requests')}`
	);
	return readAgreeAnswer(JSON.parse(data.choices[0].message.content), input);
}

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
const args = process.argv.slice(2);
const repair = args[0] === '--after';
const [first, objections] = repair ? await Promise.all(args.slice(1, 3).map(readJson)) : [];
const wanted = repair ? Object.keys(objections) : args;

const out = {};
for (const d of DISPUTES.filter((x) => wanted.length === 0 || wanted.includes(x.id))) {
	console.error(d.id);
	out[d.id] = await ask({
		topic: d.topic,
		lang: 'he',
		people: d.people.map((p) => {
			const [happens, must, flexible] = ANSWERS[d.id][p.name];
			return {
				name: p.name,
				opinion: `${p.heading}. ${p.description}`,
				details: { happens, must, flexible }
			};
		}),
		...(repair
			? {
					previous: {
						clauses: first[d.id].agreement.clauses.map((c) => c.text),
						missing: objections[d.id]
					}
				}
			: {})
	});
}
console.log(JSON.stringify(out, null, 2));
