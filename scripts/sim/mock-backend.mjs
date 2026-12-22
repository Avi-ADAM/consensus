/**
 * In-memory stand-in for the main app's /api/send gateway, limited to the
 * consensus operations. It lets the real site run end to end on this computer
 * without writing anything to production.
 *
 *   node scripts/sim/dev.mjs        # this backend plus the site, on port 5178
 *
 * To act as a participant, give each one an address of their own, so they do
 * not share cookies (noa.localhost:5178, itai.localhost:5178), and set the SSO
 * cookies there from the console:
 *   full account:      jwt=sim, id=1, un=<name>, email=<any>
 *   agreement signer:  fpval=77, un=<name>, email=<any>
 */
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function createStore() {
	let seq = 100;
	const nextId = () => String(++seq);
	const negotiations = new Map();
	const positions = new Map();
	const issues = new Map();
	const clauses = new Map();
	const args = new Map();

	const node = (id, attributes) => ({ id, attributes });
	const author = (caller) => ({
		authorExternalId: caller.externalId,
		authorType: caller.type,
		authorName: caller.name
	});
	const list = (map, test) => [...map.values()].filter(test);

	const positionNode = (p) =>
		node(p.id, {
			...p,
			votes: p.voters.size,
			voters: [...p.voters],
			// Like the main server: a registered author is linked to an account.
			author: {
				data:
					p.authorType === 'registered'
						? { id: p.authorExternalId, attributes: { username: p.authorName } }
						: null
			}
		});
	const negotiationNode = (n) =>
		node(n.id, {
			...n,
			places: { data: [] },
			positions: { data: list(positions, (p) => p.negotiationId === n.id).map(positionNode) }
		});

	/** Run one named operation the way the gateway answers it. */
	function send(queId, arg = {}, caller = {}) {
		// The main server records a registered voter by username, a signer by id.
		const voter = caller.type === 'registered' ? caller.name : caller.externalId;
		switch (queId) {
			case '40CreateNegotiation': {
				const id = nextId();
				negotiations.set(id, { ...arg, id, currentRound: 1 });
				return { data: { createNegotiation: { data: { id } } } };
			}
			case '39GetNegotiation': {
				const n = negotiations.get(String(arg.id));
				return { data: { negotiation: { data: n ? negotiationNode(n) : null } } };
			}
			case 'GetNegotiationByToken': {
				const found = list(negotiations, (n) => n.shareToken === arg.token);
				return { data: { negotiations: { data: found.map(negotiationNode) } } };
			}
			case '41CreatePosition': {
				const id = nextId();
				positions.set(id, { ...arg, ...author(caller), id, voters: new Set() });
				return { data: { createPosition: { data: { id } } } };
			}
			case '42UpdatePosition': {
				const p = positions.get(String(arg.id));
				if (p && typeof arg.location === 'number') p.location = arg.location;
				if (p && arg.support) p.voters.add(voter);
				return { data: { updatePosition: { data: { id: arg.id } } } };
			}
			case 'ListIssues':
				return {
					data: {
						issues: {
							data: list(issues, (i) => i.negotiationId === String(arg.negotiationId)).map((i) =>
								node(i.id, i)
							)
						}
					}
				};
			case 'CreateIssue': {
				const id = nextId();
				issues.set(id, { ...arg, id });
				return { data: { createIssue: { data: { id } } } };
			}
			case 'ListClauses':
				return {
					data: {
						clauses: {
							data: list(
								clauses,
								(c) =>
									c.negotiationId === String(arg.negotiationId) &&
									(!arg.positionId || c.positionId === String(arg.positionId))
							).map((c) =>
								node(c.id, {
									...c,
									issue: { data: c.issueId ? { id: c.issueId } : null },
									position: { data: { id: c.positionId } }
								})
							)
						}
					}
				};
			case 'CreateClause': {
				const id = nextId();
				clauses.set(id, { ...arg, id, confirmedByAuthor: false });
				return { data: { createClause: { data: { id } } } };
			}
			case 'UpdateClause': {
				const c = clauses.get(String(arg.id));
				if (c) Object.assign(c, arg);
				return { data: { updateClause: { data: { id: arg.id } } } };
			}
			case 'ListArguments':
				return {
					data: {
						arguments: {
							data: list(args, (a) => a.positionId === String(arg.positionId)).map((a) =>
								node(a.id, { ...a, votes: a.voters.size, voters: undefined })
							)
						}
					}
				};
			case 'CreateArgument': {
				const id = nextId();
				args.set(id, { ...arg, ...author(caller), id, voters: new Set() });
				return { data: { createArgument: { data: { id } } } };
			}
			case 'UpdateArgument': {
				args.get(String(arg.id))?.voters.add(voter);
				return { data: { updateArgument: { data: { id: arg.id } } } };
			}
			default:
				return { data: {} };
		}
	}

	return { send, visibility: (id) => negotiations.get(String(id))?.visibility };
}

function cookie(header, name) {
	const hit = (header ?? '').split(/;\s*/).find((c) => c.startsWith(`${name}=`));
	return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const store = createStore();
	const port = Number(process.env.SIM_PORT ?? 5199);
	createServer(async (req, res) => {
		const chunks = [];
		for await (const chunk of req) chunks.push(chunk);
		const raw = Buffer.concat(chunks).toString('utf8');
		let out = { data: {} };
		if (req.url === '/api/send' && raw) {
			const { data } = JSON.parse(raw);
			// Agreement signers and guests arrive with the identity our proxy verified,
			// registered users with their session.
			const caller = data.arg?.__identity ?? {
				type: 'registered',
				externalId: cookie(req.headers.cookie, 'id'),
				name: cookie(req.headers.cookie, 'un')
			};
			// The real token for signers and guests has no rights on these. Seen on the
			// live server on 2026-12-22; if the rights are added there, drop this too.
			const forbidden = caller.type !== 'registered' && /Argument|Issue|Clause/.test(data.queId);
			// Without a session a private discussion is read through its link only.
			const hidden =
				caller.type !== 'registered' &&
				data.queId === '39GetNegotiation' &&
				store.visibility(data.arg.id) === 'private';
			if (forbidden) out = { errors: [{ message: 'Forbidden access' }], data: null };
			else if (hidden) out = { data: { negotiation: { data: null } } };
			else out = store.send(data.queId, data.arg, caller);
		}
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify(out));
	}).listen(port, '127.0.0.1', () => console.log(`mock backend on http://127.0.0.1:${port}`));
}
