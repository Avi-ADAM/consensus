import { page } from 'vitest/browser';
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { setupI18n, waitLocale } from '$lib/i18n';
import AgreementView from './AgreementView.svelte';
import type { Agreement } from './thread';

const agreement: Agreement = {
	needs: [{ id: 'n1', who: 'נועה', text: 'לישון בלי לקפוא', importance: 3 }],
	common: ['אותה שורה', 'אותה שורה'],
	clauses: [{ text: 'תנור בחדר', meets: ['n1'] }],
	open: [],
	questions: [
		{ who: 'נועה', text: 'מי מביא?' },
		{ who: 'איתי', text: 'מי מביא?' }
	],
	absent: [],
	toCheck: ['אותה שורה', 'אותה שורה']
};

describe('AgreementView', () => {
	beforeAll(async () => {
		setupI18n('he');
		await waitLocale();
	});

	it('shows what each clause gives, even when the AI repeats a line', async () => {
		render(AgreementView, { agreement, people: [] });
		await expect.element(page.getByText('תנור בחדר')).toBeInTheDocument();
		await expect.element(page.getByText('לישון בלי לקפוא')).toBeInTheDocument();
		expect(page.getByText('מי מביא?').elements()).toHaveLength(2);
	});

	it('leaves the open questions out once everyone agreed', async () => {
		render(AgreementView, { agreement, people: [], final: true });
		await expect.element(page.getByText('תנור בחדר')).toBeInTheDocument();
		expect(page.getByText('מי מביא?').elements()).toHaveLength(0);
	});
});
