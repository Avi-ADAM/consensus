import { describe, expect, it } from 'vitest';
import { RateLimiter } from './aiGuard';

describe('RateLimiter', () => {
	it('allows up to the limit in one window, then refuses', () => {
		const limiter = new RateLimiter(2, 1000);
		expect(limiter.hit('a', 0)).toBe(true);
		expect(limiter.hit('a', 10)).toBe(true);
		expect(limiter.hit('a', 20)).toBe(false);
	});

	it('counts each key on its own', () => {
		const limiter = new RateLimiter(1, 1000);
		expect(limiter.hit('a', 0)).toBe(true);
		expect(limiter.hit('b', 0)).toBe(true);
		expect(limiter.hit('a', 5)).toBe(false);
	});

	it('starts a new window once the old one ends', () => {
		const limiter = new RateLimiter(1, 1000);
		expect(limiter.hit('a', 0)).toBe(true);
		expect(limiter.hit('a', 999)).toBe(false);
		expect(limiter.hit('a', 1000)).toBe(true);
	});
});
