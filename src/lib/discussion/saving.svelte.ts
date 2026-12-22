/** One save at a time, and then the discussion as the server has it. */
export class Saving {
	busy = $state(false);
	error = $state<string | null>(null);

	constructor(private readonly refresh: () => Promise<void>) {}

	/** Resolves false, with `error` set, when `action` failed or saved nothing. */
	async run(action: () => Promise<unknown>, failure: string): Promise<boolean> {
		if (this.busy) return false;
		this.busy = true;
		this.error = null;
		try {
			if (!(await action())) throw new Error('not saved');
			await this.refresh();
			return true;
		} catch {
			this.error = failure;
			return false;
		} finally {
			this.busy = false;
		}
	}
}
