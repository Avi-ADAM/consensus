/**
 * May a visitor without an account touch the discussion they name by number?
 *
 * Agreement signers and guests ride the service token, which reads and writes
 * any discussion. A discussion anyone may open by number is fine. A private one,
 * or one bridged from a proposal in the main app (its terms are nobody else's
 * business), needs the invite token that comes with its link. A position named
 * along with it has to be one of its own, or the check would say nothing.
 */

type Send = (queId: string, arg: Record<string, unknown>) => Promise<unknown>;

interface Node {
	id?: unknown;
	attributes?: {
		visibility?: unknown;
		sourceType?: unknown;
		positions?: { data?: { id?: unknown }[] };
	};
}

interface Target {
	negotiationId?: unknown;
	inviteToken?: unknown;
	positionId?: unknown;
}

export async function mayOpenDiscussion(
	send: Send,
	{ negotiationId, inviteToken, positionId }: Target
): Promise<boolean> {
	const id = negotiationId == null ? '' : String(negotiationId);
	if (!id) return false;
	const holdsPosition = (n: Node) =>
		positionId == null ||
		(n.attributes?.positions?.data ?? []).some((p) => String(p.id) === String(positionId));

	if (typeof inviteToken === 'string' && inviteToken) {
		const res = (await send('GetNegotiationByToken', { token: inviteToken })) as {
			data?: { negotiations?: { data?: Node[] } };
		} | null;
		const found = (res?.data?.negotiations?.data ?? []).find((n) => String(n.id) === id);
		if (found) return holdsPosition(found);
	}

	const res = (await send('39GetNegotiation', { id })) as {
		data?: { negotiation?: { data?: Node | null } };
	} | null;
	const node = res?.data?.negotiation?.data;
	return (
		!!node &&
		node.attributes?.visibility !== 'private' &&
		!node.attributes?.sourceType &&
		holdsPosition(node)
	);
}
