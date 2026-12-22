/* ── Who stands with whom ───────────────────────────────────────────────────
 * Finds the sides of an open discussion from what matters to people, without
 * anyone declaring one, and says for each need on which sides it matters.
 *
 * 1. Correspondence analysis gives every participant a point, so that people
 *    whose needs go together are close even when they marked different ones.
 *    (Comparing people two by two is not enough: with three or four marks each,
 *    two people of one side often share none.)
 * 2. The points are grouped into two to four sides, as many as separate best, and
 *    groups that care about mostly the same things are joined again.
 * 3. A need is measured by the share of each side it matters to, not by heads,
 *    so a large side does not outweigh a small one.
 *
 * Nothing here depends on the order people are listed in. */

export interface Marks {
	key: string;
	needs: Set<string>;
}

export interface Sides {
	/** Side of each participant, 0-based; the largest side is 0. */
	of: Map<string, number>;
	count: number;
	/** For each need, the share of every side that holds it (0..1). */
	shares: Map<string, number[]>;
	/** Participants of each side, in a steady order for drawing. */
	members: string[][];
	/** People who share nothing with anyone yet, so belong to no side. */
	loose: string[];
}

type Vector = number[];

const MAX_SIDES = 4;
/** With so few people each one is a side of their own. */
export const TOO_FEW = 5;
/** Below this the groups run into each other: better to say there are no sides. */
const CLEAR = 0.25;
/** Groups at least this alike in what matters to them are one side, not two. */
const SAME = 0.6;

export function findSides(people: Marks[], needIds: string[]): Sides {
	// Sorted by what they said, so the result does not depend on the list's order.
	const signature = (p: Marks) => needIds.map((id) => (p.needs.has(id) ? '1' : '0')).join('');
	const list = [...people]
		.map((p) => ({ ...p, signature: signature(p) }))
		.sort((a, b) =>
			a.signature === b.signature ? (a.key < b.key ? -1 : 1) : a.signature < b.signature ? 1 : -1
		);

	// What one person marked says nothing about who stands with whom, and would
	// pull the whole analysis towards that person.
	const common = needIds.filter((id) => list.filter((p) => p.needs.has(id)).length > 1);
	const few = list.length <= TOO_FEW;
	const placed = few ? list : list.filter((p) => common.some((id) => p.needs.has(id)));
	const loose = list.filter((p) => !placed.includes(p)).map((p) => p.key);

	let labels: number[];
	if (few) labels = placed.map((_, i) => i);
	else if (placed.length <= TOO_FEW) labels = placed.map(() => 0);
	else labels = join(group(place(placed, common)), placed, common);

	// Name the sides by size, so the same crowd is always drawn the same way.
	const size = new Map<number, number>();
	for (const l of labels) size.set(l, (size.get(l) ?? 0) + 1);
	const order = [...size.keys()].sort(
		(a, b) => size.get(b)! - size.get(a)! || labels.indexOf(a) - labels.indexOf(b)
	);
	const members: string[][] = order.map(() => []);
	const of = new Map<string, number>();
	placed.forEach((p, i) => {
		const side = order.indexOf(labels[i]);
		of.set(p.key, side);
		members[side].push(p.key);
	});

	const shares = new Map(
		needIds.map((id) => [
			id,
			members.map(
				(keys, side) =>
					list.filter((p) => of.get(p.key) === side && p.needs.has(id)).length / keys.length
			)
		])
	);
	return { of, count: members.length, shares, members, loose };
}

/** Correspondence analysis: a point for each person on the two main divisions. */
function place(people: Marks[], needIds: string[]): Vector[] {
	const rows: number[][] = people.map((p) => needIds.map((id) => Number(p.needs.has(id))));
	const total = rows.flat().reduce((a, b) => a + b, 0);
	const r = rows.map((row) => row.reduce((a, b) => a + b, 0) / total);
	const c = needIds.map((_, j) => rows.reduce((a, row) => a + row[j], 0) / total);
	const used = needIds.map((_, j) => j).filter((j) => c[j] > 0);

	// Standardized residuals: how far each mark is from what chance would give.
	const z = rows.map((row, i) =>
		used.map((j) => (row[j] / total - r[i] * c[j]) / Math.sqrt(r[i] * c[j]))
	);
	const m = used.length;
	const cross = Array.from({ length: m }, (_, a) =>
		Array.from({ length: m }, (_, b) => z.reduce((sum, row) => sum + row[a] * row[b], 0))
	);
	const axes = mainAxes(cross, 2);
	return z.map((row, i) =>
		axes.map((axis) => row.reduce((sum, v, a) => sum + v * axis[a], 0) / Math.sqrt(r[i]))
	);
}

/** The eigenvectors of a symmetric matrix with the largest eigenvalues (Jacobi). */
function mainAxes(matrix: number[][], count: number): Vector[] {
	const n = matrix.length;
	const a = matrix.map((row) => [...row]);
	const v: number[][] = a.map((_, i) => a.map((_, j) => Number(i === j)));
	for (let sweep = 0; sweep < 60; sweep++) {
		let off = 0;
		for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
		if (off < 1e-18) break;
		for (let p = 0; p < n; p++) {
			for (let q = p + 1; q < n; q++) {
				if (Math.abs(a[p][q]) < 1e-15) continue;
				const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
				const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
				const cos = 1 / Math.sqrt(t * t + 1);
				const sin = t * cos;
				for (let k = 0; k < n; k++) {
					const [x, y] = [a[k][p], a[k][q]];
					a[k][p] = cos * x - sin * y;
					a[k][q] = sin * x + cos * y;
				}
				for (let k = 0; k < n; k++) {
					const [x, y] = [a[p][k], a[q][k]];
					a[p][k] = cos * x - sin * y;
					a[q][k] = sin * x + cos * y;
				}
				for (let k = 0; k < n; k++) {
					const [x, y] = [v[k][p], v[k][q]];
					v[k][p] = cos * x - sin * y;
					v[k][q] = sin * x + cos * y;
				}
			}
		}
	}
	return a
		.map((row, i) => ({ value: row[i], i }))
		.sort((x, y) => y.value - x.value)
		.slice(0, count)
		.map(({ i }) => v.map((row) => row[i]));
}

const distance = (a: Vector, b: Vector) => Math.hypot(...a.map((x, i) => x - b[i]));

/** Two to four groups, whichever number separates best; one when none does. */
function group(points: Vector[]): number[] {
	let best = { score: CLEAR, labels: points.map(() => 0) };
	for (let k = 2; k <= Math.min(MAX_SIDES, Math.floor(points.length / 2)); k++) {
		const labels = kMeans(points, k);
		const sizes = Array.from({ length: k }, (_, g) => labels.filter((l) => l === g).length);
		// Someone alone is not a side.
		if (sizes.some((s) => s < 2)) continue;
		const score = separation(points, labels, k);
		if (score > best.score + 1e-9) best = { score, labels };
	}
	return best.labels;
}

/** Join groups while two of them care about mostly the same things. */
function join(labels: number[], people: Marks[], needIds: string[]): number[] {
	let current = labels;
	for (;;) {
		const names = [...new Set(current)].sort((a, b) => a - b);
		const profile = new Map(
			names.map((g) => {
				const mine = people.filter((_, i) => current[i] === g);
				return [g, needIds.map((id) => mine.filter((p) => p.needs.has(id)).length / mine.length)];
			})
		);
		let closest: { a: number; b: number; alike: number } | null = null;
		for (const a of names) {
			for (const b of names) {
				if (b <= a) continue;
				const [x, y] = [profile.get(a)!, profile.get(b)!];
				const alike =
					x.reduce((s, v, i) => s + v * y[i], 0) / (Math.hypot(...x) * Math.hypot(...y) || 1);
				if (alike >= SAME && (!closest || alike > closest.alike)) closest = { a, b, alike };
			}
		}
		if (!closest) return current;
		const { a, b } = closest;
		current = current.map((l) => (l === b ? a : l));
	}
}

function kMeans(points: Vector[], k: number): number[] {
	// Starts from the people furthest apart, never from chance.
	const middle = points[0].map((_, d) => points.reduce((s, p) => s + p[d], 0) / points.length);
	const pick = (score: (p: Vector) => number) =>
		points.reduce((top, p) => (score(p) > score(top) + 1e-9 ? p : top), points[0]);
	const centres = [pick((p) => distance(p, middle))];
	while (centres.length < k) {
		centres.push(pick((p) => Math.min(...centres.map((c) => distance(p, c)))));
	}

	let labels: number[] = [];
	for (let pass = 0; pass < 100; pass++) {
		const next = points.map((p) =>
			centres.reduce(
				(near, c, g) => (distance(p, c) < distance(p, centres[near]) - 1e-9 ? g : near),
				0
			)
		);
		if (next.every((l, i) => l === labels[i])) break;
		labels = next;
		centres.forEach((c, g) => {
			const mine = points.filter((_, i) => labels[i] === g);
			if (mine.length > 0) {
				centres[g] = c.map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length);
			}
		});
	}
	return labels;
}

/** Mean silhouette: near 1 when everyone is far closer to their own group. */
function separation(points: Vector[], labels: number[], k: number): number {
	let sum = 0;
	points.forEach((p, i) => {
		const mean = Array.from({ length: k }, (_, g) => {
			const others = points.filter((_, j) => j !== i && labels[j] === g);
			return others.length > 0
				? others.reduce((s, q) => s + distance(p, q), 0) / others.length
				: Infinity;
		});
		const own = mean[labels[i]];
		const other = Math.min(...mean.filter((_, g) => g !== labels[i]));
		sum += (other - own) / Math.max(own, other, 1e-9);
	});
	return sum / points.length;
}
