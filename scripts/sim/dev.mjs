/**
 * The real site over the in-memory backend, on http://localhost:5178.
 * Nothing is read from or written to production; only the AI calls are real.
 *
 *   node scripts/sim/dev.mjs
 */
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const backendPort = process.env.SIM_PORT ?? '5199';
const run = (args, env = {}) =>
	spawn(process.execPath, args, { stdio: 'inherit', env: { ...process.env, ...env } });

const children = [
	run([resolve('scripts/sim/mock-backend.mjs')], { SIM_PORT: backendPort }),
	run([resolve('node_modules/vite/bin/vite.js'), 'dev', '--port', '5178', '--strictPort'], {
		// Inline variables win over .env, so production is never contacted.
		MAIN_APP_URL: `http://127.0.0.1:${backendPort}`,
		PROXY_SHARED_SECRET: ''
	})
];
const stop = () => children.forEach((c) => c.kill());
children.forEach((c) => c.on('exit', stop));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
