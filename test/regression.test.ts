import { Minotaur } from '../nodes/Minotaur/Minotaur.node';
import { findOperation } from '../nodes/Minotaur/resources';
import { mockContext } from './helpers';

describe('operations that already existed keep working', () => {
	it('contact list: same operation value, endpoint and paginate body as v0.2.5', async () => {
		// Params exactly as an already saved v0.2.5 workflow stores them (no returnAll).
		const { ctx, requests } = mockContext({
			limit: 50,
			location_locality: '',
			location_region: '',
			location_country: '',
			company: '',
			industry: '',
			job_title: '',
			location_postal_code: '',
		});
		await findOperation('contact', 'list')!.run.call(ctx, 0);
		expect(requests[0]).toMatchObject({
			method: 'POST',
			url: 'https://api.minotaursales.io/api/ext/contacts/list',
			body: { paginate: { page: 1, limit: 50 } },
		});
	});

	it('company list: same operation value and endpoint as v0.2.5', async () => {
		const { ctx, requests } = mockContext({ limit: 10 });
		await findOperation('company', 'list')!.run.call(ctx, 0);
		expect(requests[0]).toMatchObject({
			method: 'POST',
			url: 'https://api.minotaursales.io/api/ext/company/list',
			body: { paginate: { page: 1, limit: 10 } },
		});
	});

	it('filters are sent as flat string arrays (API expects string[])', async () => {
		const { ctx, requests } = mockContext({
			limit: 5,
			location_locality: 'Bogota, Medellin',
			job_title: 'CTO',
			additionalFilters: '{"verification_status":["VALID"]}',
		});
		await findOperation('contact', 'list')!.run.call(ctx, 0);
		expect(requests[0].body.filters).toEqual({
			location_locality: ['Bogota', 'Medellin'],
			job_title: ['CTO'],
			verification_status: ['VALID'],
		});
	});
});

describe('pagination', () => {
	it('returnAll walks pages until a short page', async () => {
		const page = (n: number) => Array.from({ length: n }, (_, k) => ({ id: k }));
		const sizes = [100, 100, 7];
		const { ctx, requests } = mockContext({ returnAll: true }, () => page(sizes.shift()!));
		const result = (await findOperation('contact', 'list')!.run.call(ctx, 0)) as unknown[];
		expect(result).toHaveLength(207);
		expect(requests.map((r) => r.body.paginate.page)).toEqual([1, 2, 3]);
	});
});

describe('credentials baseUrl', () => {
	it('uses the configured host and trims trailing slashes', async () => {
		const { ctx, requests } = mockContext({}, undefined, { baseUrl: 'https://staging.example.com//' });
		await findOperation('customer', 'getSummary')!.run.call(ctx, 0);
		expect(requests[0].url).toBe('https://staging.example.com/api/ext/customer/summary');
	});
});

describe('Minotaur.execute', () => {
	it('emits one item per array element and resolves resource per item', async () => {
		const { ctx } = mockContext(
			{ resource: 'pipeline', operation: 'getMany' },
			() => [{ id: 'a' }, { id: 'b' }],
		);
		const [out] = await new Minotaur().execute.call(ctx);
		expect(out.map((o) => o.json)).toEqual([{ id: 'a' }, { id: 'b' }]);
	});

	it('wraps a single object response in one item', async () => {
		const { ctx } = mockContext({ resource: 'customer', operation: 'getSummary' }, () => ({ ok: 1 }));
		const [out] = await new Minotaur().execute.call(ctx);
		expect(out).toEqual([{ json: { ok: 1 }, pairedItem: { item: 0 } }]);
	});

	it('rejects an unknown operation instead of silently skipping it', async () => {
		const { ctx } = mockContext({ resource: 'contact', operation: 'nope' });
		await expect(new Minotaur().execute.call(ctx)).rejects.toThrow(/not supported/);
	});

	it('continueOnFail returns the error as an item', async () => {
		const { ctx } = mockContext(
			{ resource: 'customer', operation: 'getSummary' },
			() => {
				throw new Error('boom');
			},
			{ continueOnFail: true },
		);
		const [out] = await new Minotaur().execute.call(ctx);
		expect(out[0].json).toEqual({ error: 'boom' });
	});

	it('invalid JSON parameters fail with a clear message', async () => {
		const { ctx } = mockContext({ resource: 'contact', operation: 'update', id: 'x', updateFields: '{bad' });
		await expect(new Minotaur().execute.call(ctx)).rejects.toThrow(/not valid JSON/);
	});
});
