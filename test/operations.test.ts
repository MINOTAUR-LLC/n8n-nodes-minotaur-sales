import { findOperation, resources } from '../nodes/Minotaur/resources';
import { mockContext } from './helpers';

const BASE = 'https://api.minotaursales.io/api/ext';
const UUID = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

interface Case {
	op: string;
	params: Record<string, unknown>;
	method: string;
	path: string;
	body?: unknown;
}

const limit = { returnAll: false, limit: 25 };
const noFilters = {
	location_locality: '',
	location_region: '',
	location_country: '',
	company: '',
	industry: '',
	job_title: '',
	location_postal_code: '',
	additionalFilters: '{}',
};

const cases: Record<string, Case[]> = {
	contact: [
		{
			op: 'list',
			params: { ...limit, ...noFilters },
			method: 'POST',
			path: '/contacts/list',
			body: { filters: {}, paginate: { page: 1, limit: 25 } },
		},
		{
			op: 'metadata',
			params: noFilters,
			method: 'POST',
			path: '/contacts/metadata',
			body: { filters: {}, paginate: { page: 1, limit: 1 } },
		},
		{
			op: 'create',
			params: { first_name: 'Ana', last_name: 'Diaz', work_email: 'a@b.co', additionalFields: '{"job_title":"CTO"}' },
			method: 'POST',
			path: '/contacts',
			body: { job_title: 'CTO', first_name: 'Ana', last_name: 'Diaz', work_email: 'a@b.co' },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/contacts/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, updateFields: '{"job_title":"CEO"}' },
			method: 'PATCH',
			path: `/contacts/${UUID}`,
			body: { job_title: 'CEO' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/contacts/${UUID}` },
		{
			op: 'bulkUpsert',
			params: { contacts: '[{"work_email":"a@b.co"}]' },
			method: 'POST',
			path: '/contacts/bulk-upsert',
			body: { contacts: [{ work_email: 'a@b.co' }] },
		},
		{
			op: 'bulkAssign',
			params: { contact_ids: `${UUID}, ${OTHER}`, assigned_to: OTHER },
			method: 'POST',
			path: '/contacts/bulk-assign',
			body: { contact_ids: [UUID, OTHER], assigned_to: OTHER },
		},
		{
			op: 'bulkDelete',
			params: { ids: UUID },
			method: 'POST',
			path: '/contacts/bulk-delete',
			body: { ids: [UUID] },
		},
	],
	list: [
		{
			op: 'create',
			params: { name: 'Q1', visibility: 'PRIVATE', additionalFields: '{}' },
			method: 'POST',
			path: '/list-contact',
			body: { name: 'Q1', visibility: 'PRIVATE' },
		},
		{
			op: 'getMany',
			params: { ...limit, name: 'Q' },
			method: 'POST',
			path: '/list-contact/list',
			body: { where: [{ field: 'name', value: 'Q' }], page: 1, limit: 25 },
		},
		{
			op: 'update',
			params: { id: UUID, name: 'New', additionalFields: '{}' },
			method: 'PATCH',
			path: `/list-contact/${UUID}`,
			body: { name: 'New' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/list-contact/${UUID}` },
		{
			op: 'removeContacts',
			params: { id: UUID, list_contacts_details_ids: OTHER },
			method: 'POST',
			path: `/list-contact-details/remove-contacts/${UUID}`,
			body: { list_contacts_details_ids: [OTHER] },
		},
		{
			op: 'moveContacts',
			params: { source_list_id: UUID, target_list_id: OTHER, list_contacts_details_ids: `${UUID},${OTHER}` },
			method: 'POST',
			path: '/list-contact-details/move-contacts',
			body: { source_list_id: UUID, target_list_id: OTHER, list_contacts_details_ids: [UUID, OTHER] },
		},
		{
			op: 'duplicate',
			params: { list_id: UUID, new_name: 'Copy', additionalFields: '{}' },
			method: 'POST',
			path: '/list-contact/duplicate',
			body: { list_id: UUID, new_name: 'Copy' },
		},
		{ op: 'verifyContacts', params: { id: UUID }, method: 'POST', path: `/list-contact/verify-contacts/${UUID}` },
		{
			op: 'getContacts',
			params: { id: UUID, ...limit, ...noFilters },
			method: 'POST',
			path: `/list-contact-details/contacts/${UUID}`,
			body: { filters: {}, paginate: { page: 1, limit: 25 } },
		},
		{
			op: 'addContacts',
			params: { list_id: UUID, contact_ids: `${UUID}, ${UUID}` },
			method: 'POST',
			path: '/list-contact-details/add-contacts',
			body: { list_id: UUID, contact_ids: [UUID, UUID] },
		},
	],
	company: [
		{
			op: 'list',
			params: { ...limit, location_locality: '', location_region: '', location_country: '', additionalFilters: '{}' },
			method: 'POST',
			path: '/company/list',
			body: { filters: {}, paginate: { page: 1, limit: 25 } },
		},
		{
			op: 'metadata',
			params: { location_locality: '', location_region: '', location_country: '', additionalFilters: '{}' },
			method: 'POST',
			path: '/company/metadata',
			body: { filters: {}, paginate: { page: 1, limit: 1 } },
		},
		{
			op: 'create',
			params: { type: 'COMPANY', company_name: 'Acme', additionalFields: '{}' },
			method: 'POST',
			path: '/company',
			body: { type: 'COMPANY', company_name: 'Acme' },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/company/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, updateFields: '{"industry":"Retail"}' },
			method: 'PATCH',
			path: `/company/${UUID}`,
			body: { industry: 'Retail' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/company/${UUID}` },
	],
	product: [
		{ op: 'list', params: { ...limit, name: '' }, method: 'POST', path: '/products/list', body: { paginate: { page: 1, limit: 25 } } },
		{
			op: 'create',
			params: { name: 'P', price: 10, unit: 'u', visibility: 'PUBLIC', additionalFields: '{"currency":"USD"}' },
			method: 'POST',
			path: '/products',
			body: { currency: 'USD', name: 'P', price: 10, unit: 'u', visibility: 'PUBLIC' },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/products/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, updateFields: '{"price":5}' },
			method: 'PATCH',
			path: `/products/${UUID}`,
			body: { price: 5 },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/products/${UUID}` },
	],
	opportunity: [
		{ op: 'list', params: { ...limit, filters: '{}' }, method: 'POST', path: '/opportunities/list', body: { paginate: { page: 1, limit: 25 } } },
		{ op: 'create', params: { body: '{"name":"Deal"}' }, method: 'POST', path: '/opportunities', body: { name: 'Deal' } },
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/opportunities/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, updateFields: '{"priority":"HIGH"}' },
			method: 'PATCH',
			path: `/opportunities/${UUID}`,
			body: { priority: 'HIGH' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/opportunities/${UUID}` },
		{
			op: 'changeStage',
			params: { id: UUID, stage_id: OTHER },
			method: 'PATCH',
			path: `/opportunities/${UUID}/change-stage`,
			body: { stage_id: OTHER },
		},
	],
	pipeline: [
		{ op: 'getMany', params: {}, method: 'GET', path: '/pipelines' },
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/pipelines/${UUID}` },
		{
			op: 'listStages',
			params: { pipeline_id: UUID, ...limit },
			method: 'POST',
			path: '/stages/list',
			body: { pipeline_id: UUID, paginate: { page: 1, limit: 25 } },
		},
	],
	user: [
		{ op: 'getMany', params: { excludeSelf: true }, method: 'GET', path: '/users' },
	],
	note: [
		{
			op: 'create',
			params: { fields: `{"title":"N","entity":"CONTACT","entity_id":"${UUID}"}` },
			method: 'POST',
			path: '/notes',
			body: { title: 'N', entity: 'CONTACT', entity_id: UUID },
		},
		{
			op: 'getMany',
			params: { entity: 'CONTACT', entity_id: UUID },
			method: 'POST',
			path: '/notes/list-entity',
			body: { entity: 'CONTACT', entity_id: UUID },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/notes/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, fields: '{"title":"T"}' },
			method: 'PATCH',
			path: `/notes/${UUID}`,
			body: { title: 'T' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/notes/${UUID}` },
	],
	task: [
		{
			op: 'create',
			params: { fields: '{"description":"Call"}' },
			method: 'POST',
			path: '/tasks',
			body: { description: 'Call' },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/tasks/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, fields: '{"description":"X"}' },
			method: 'PATCH',
			path: `/tasks/${UUID}`,
			body: { description: 'X' },
		},
		{
			op: 'updateStatus',
			params: { id: UUID, status: 'COMPLETED' },
			method: 'PATCH',
			path: `/tasks/${UUID}/status`,
			body: { status: 'COMPLETED' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/tasks/${UUID}` },
		{
			op: 'getManyByContact',
			params: { ...limit, parentId: UUID },
			method: 'POST',
			path: `/tasks/list/contact/${UUID}`,
			body: { page: 1, limit: 25 },
		},
		{
			op: 'getManyByOpportunity',
			params: { ...limit, parentId: UUID },
			method: 'POST',
			path: `/tasks/list/opportunity/${UUID}`,
			body: { page: 1, limit: 25 },
		},
	],
	call: [
		{
			op: 'create',
			params: { fields: '{"duration_seconds":300}' },
			method: 'POST',
			path: '/calls',
			body: { duration_seconds: 300 },
		},
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/calls/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, fields: '{"notes":"X"}' },
			method: 'PATCH',
			path: `/calls/${UUID}`,
			body: { notes: 'X' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/calls/${UUID}` },
		{
			op: 'getManyByContact',
			params: { ...limit, parentId: UUID },
			method: 'POST',
			path: `/calls/list/contact/${UUID}`,
			body: { page: 1, limit: 25 },
		},
		{
			op: 'getManyByOpportunity',
			params: { ...limit, parentId: UUID },
			method: 'POST',
			path: `/calls/list/opportunity/${UUID}`,
			body: { page: 1, limit: 25 },
		},
	],
	meeting: [
		{
			op: 'createForContact',
			params: { parentId: UUID, fields: '{"meeting_title":"M"}' },
			method: 'POST',
			path: `/meetings/${UUID}`,
			body: { meeting_title: 'M' },
		},
		{
			op: 'createForOpportunity',
			params: { parentId: UUID, fields: '{"meeting_title":"M"}' },
			method: 'POST',
			path: `/meetings/opportunity/${UUID}`,
			body: { meeting_title: 'M' },
		},
		{ op: 'getManyByContact', params: { parentId: UUID }, method: 'GET', path: `/meetings/by-contact/${UUID}` },
		{ op: 'get', params: { id: UUID }, method: 'GET', path: `/meetings/${UUID}` },
		{
			op: 'update',
			params: { id: UUID, fields: '{"meeting_title":"Z"}' },
			method: 'PATCH',
			path: `/meetings/${UUID}`,
			body: { meeting_title: 'Z' },
		},
		{ op: 'delete', params: { id: UUID }, method: 'DELETE', path: `/meetings/${UUID}` },
	],
	customer: [{ op: 'getSummary', params: {}, method: 'GET', path: '/customer/summary' }],
	prospect: [
		{
			op: 'getFilters',
			params: { source: 'job_title', search: 'cto' },
			method: 'POST',
			path: '/prospect/filters',
			body: { source: 'job_title', search: 'cto' },
		},
		{
			op: 'getMetadata',
			params: { filters: '{"job_title":["CTO"]}', all_contacts: false },
			method: 'POST',
			path: '/prospect/metadata',
			body: { filters: { job_title: ['CTO'] }, paginate: { page: 1, limit: 10 }, all_contacts: false },
		},
		{
			op: 'list',
			params: { ...limit, filters: '{}', all_contacts: true },
			method: 'POST',
			path: '/prospect/list',
			body: { filters: {}, all_contacts: true, paginate: { page: 1, limit: 25 } },
		},
	],
};

describe('operation request mapping', () => {
	for (const [resource, resourceCases] of Object.entries(cases)) {
		describe(resource, () => {
			it.each(resourceCases.map((c) => [c.op, c] as const))('%s', async (_name, c) => {
				const op = findOperation(resource, c.op)!;
				expect(op).toBeDefined();
				const { ctx, requests } = mockContext(c.params);
				await op.run.call(ctx, 0);
				expect(requests).toHaveLength(1);
				expect(requests[0].method).toBe(c.method);
				expect(requests[0].url).toBe(`${BASE}${c.path}`);
				if (c.body === undefined) {
					expect(requests[0].body).toBeUndefined();
				} else {
					expect(requests[0].body).toEqual(c.body);
				}
			});
		});
	}

	it('has a test for every exposed operation', () => {
		for (const resource of resources) {
			const tested = (cases[resource.value] ?? []).map((c) => c.op).sort();
			expect(tested).toEqual(resource.operations.map((o) => o.value).sort());
		}
	});
});

describe('exposed surface', () => {
	it('only reads users: no write call on /users', () => {
		for (const c of cases.user) {
			expect(c.method).toBe('GET');
		}
	});

	it('does not expose payments, user management, auth or backoffice endpoints (only read-only GET /users)', async () => {
		const forbidden = /service-handler|\/payment|\/auth|\/user(?!s$)|\/bo\/|api-key|billing|invitation/;
		for (const [resource, resourceCases] of Object.entries(cases)) {
			for (const c of resourceCases) {
				expect(`${resource}.${c.op} ${c.path}`).not.toMatch(forbidden);
			}
		}
	});
});
