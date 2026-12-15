import type { INodeProperties } from 'n8n-workflow';
import {
	idParam,
	jsonParam,
	paginationParams,
	type Operation,
	type Resource,
} from '../helpers/operations';
import {
	buildListFilters,
	listPaginated,
	minotaurRequest,
	parseJsonArray,
	splitList,
	parseJsonObject,
} from '../helpers/request';

const FILTER_FIELDS = [
	'location_locality',
	'location_region',
	'location_country',
	'company',
	'industry',
	'job_title',
	'location_postal_code',
];

const filterParam = (displayName: string, name: string, description: string): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	default: '',
	description,
});

export const contactFilterProperties: INodeProperties[] = [
	filterParam('City', 'location_locality', 'City names to filter by (comma separated)'),
	filterParam('Regions/States', 'location_region', 'Regions or states to filter by (comma separated)'),
	filterParam('Countries', 'location_country', 'Country names to filter by (comma separated)'),
	filterParam('Company Names', 'company', 'Company names to filter by (comma separated)'),
	filterParam('Industries', 'industry', 'Industries to filter by (comma separated)'),
	filterParam('Job Titles', 'job_title', 'Job titles to filter by (comma separated)'),
	filterParam('Postal Codes', 'location_postal_code', 'Postal codes to filter by (comma separated)'),
	jsonParam(
		'Additional Filters (JSON)',
		'additionalFilters',
		'Any other filter accepted by the API, e.g. {"verification_status": ["VALID"]}',
	),
];

export function buildContactFilters(ctx: Parameters<typeof buildListFilters>[0], i: number) {
	return {
		...buildListFilters(ctx, i, FILTER_FIELDS),
		...parseJsonObject(ctx, i, 'additionalFilters'),
	};
}

const list: Operation = {
	value: 'list',
	name: 'Get Many',
	action: 'Get many contacts',
	description: 'List contacts using filters',
	properties: [...paginationParams, ...contactFilterProperties],
	async run(i) {
		return listPaginated(this, i, '/contacts/list', { filters: buildContactFilters(this, i) });
	},
};

const metadata: Operation = {
	value: 'metadata',
	name: 'Get Metadata',
	action: 'Get contacts metadata',
	description: 'Get totals and metadata for a contact filter',
	properties: contactFilterProperties,
	async run(i) {
		return minotaurRequest(this, 'POST', '/contacts/metadata', {
			body: { filters: buildContactFilters(this, i), paginate: { page: 1, limit: 1 } },
		});
	},
};

const create: Operation = {
	value: 'create',
	name: 'Create',
	action: 'Create a contact',
	description: 'Create a contact',
	properties: [
		{ displayName: 'First Name', name: 'first_name', type: 'string', required: true, default: '' },
		{ displayName: 'Last Name', name: 'last_name', type: 'string', required: true, default: '' },
		{
			displayName: 'Work Email',
			name: 'work_email',
			type: 'string',
			placeholder: 'name@email.com',
			required: true,
			default: '',
		},
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Other contact fields, e.g. {"job_title": "CTO", "list_ids": ["<uuid>"]}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/contacts', {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				first_name: this.getNodeParameter('first_name', i) as string,
				last_name: this.getNodeParameter('last_name', i) as string,
				work_email: this.getNodeParameter('work_email', i) as string,
			},
		});
	},
};

const get: Operation = {
	value: 'get',
	name: 'Get',
	action: 'Get a contact',
	description: 'Get a contact by ID',
	properties: [idParam('Contact ID')],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'GET', `/contacts/${id}`);
	},
};

const update: Operation = {
	value: 'update',
	name: 'Update',
	action: 'Update a contact',
	description: 'Update a contact',
	properties: [
		idParam('Contact ID'),
		jsonParam('Fields (JSON)', 'updateFields', 'Fields to update, e.g. {"job_title": "CEO"}', true),
	],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'PATCH', `/contacts/${id}`, {
			body: parseJsonObject(this, i, 'updateFields'),
		});
	},
};

const del: Operation = {
	value: 'delete',
	name: 'Delete',
	action: 'Delete a contact',
	description: 'Delete a contact',
	properties: [idParam('Contact ID')],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'DELETE', `/contacts/${id}`);
	},
};

const bulkUpsert: Operation = {
	value: 'bulkUpsert',
	name: 'Bulk Upsert',
	action: 'Create or update many contacts',
	description: 'Create or update up to 500 contacts, matching existing ones by work email',
	properties: [
		jsonParam(
			'Contacts (JSON)',
			'contacts',
			'Array of 1-500 contacts, e.g. [{"first_name": "Ana", "last_name": "Lopez", "work_email": "ana@example.com"}]',
			true,
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/contacts/bulk-upsert', {
			body: { contacts: parseJsonArray(this, i, 'contacts') },
		});
	},
};

const bulkAssign: Operation = {
	value: 'bulkAssign',
	name: 'Bulk Assign',
	action: 'Assign many contacts to a user',
	description: 'Assign up to 500 contacts to a user (get the user ID with User > Get Many)',
	properties: [
		{
			displayName: 'Contact IDs',
			name: 'contact_ids',
			type: 'string',
			required: true,
			default: '',
			description: 'Contact UUIDs, comma-separated',
		},
		idParam('Assign To (User ID)', 'assigned_to'),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/contacts/bulk-assign', {
			body: {
				contact_ids: splitList(this.getNodeParameter('contact_ids', i)),
				assigned_to: this.getNodeParameter('assigned_to', i) as string,
			},
		});
	},
};

const bulkDelete: Operation = {
	value: 'bulkDelete',
	name: 'Bulk Delete',
	action: 'Delete many contacts',
	description: 'Delete contacts by ID',
	properties: [
		{
			displayName: 'Contact IDs',
			name: 'ids',
			type: 'string',
			required: true,
			default: '',
			description: 'Contact UUIDs, comma-separated',
		},
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/contacts/bulk-delete', {
			body: { ids: splitList(this.getNodeParameter('ids', i)) },
		});
	},
};

export const contact: Resource = {
	value: 'contact',
	name: 'Contact',
	operations: [list, metadata, create, get, update, del, bulkUpsert, bulkAssign, bulkDelete],
};
