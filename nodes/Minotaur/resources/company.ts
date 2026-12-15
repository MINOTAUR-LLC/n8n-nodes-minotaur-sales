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
	parseJsonObject,
} from '../helpers/request';

const FILTER_FIELDS = ['location_locality', 'location_region', 'location_country'];

const filterProperties: INodeProperties[] = [
	{
		displayName: 'City',
		name: 'location_locality',
		type: 'string',
		default: '',
		description: 'City names to filter by (comma-separated)',
	},
	{
		displayName: 'Regions/States',
		name: 'location_region',
		type: 'string',
		default: '',
		description: 'Regions or states to filter by (comma-separated)',
	},
	{
		displayName: 'Countries',
		name: 'location_country',
		type: 'string',
		default: '',
		description: 'Country names to filter by (comma-separated)',
	},
	jsonParam(
		'Additional Filters (JSON)',
		'additionalFilters',
		'Any other filter accepted by the API, e.g. {"industry": ["Software"]}',
	),
];

function filters(ctx: Parameters<typeof buildListFilters>[0], i: number) {
	return {
		...buildListFilters(ctx, i, FILTER_FIELDS),
		...parseJsonObject(ctx, i, 'additionalFilters'),
	};
}

const list: Operation = {
	value: 'list',
	name: 'Get Many',
	action: 'Get many companies',
	description: 'List companies using filters',
	properties: [...paginationParams, ...filterProperties],
	async run(i) {
		return listPaginated(this, i, '/company/list', { filters: filters(this, i) });
	},
};

const metadata: Operation = {
	value: 'metadata',
	name: 'Get Metadata',
	action: 'Get companies metadata',
	description: 'Get totals and metadata for a company filter',
	properties: filterProperties,
	async run(i) {
		return minotaurRequest(this, 'POST', '/company/metadata', {
			body: { filters: filters(this, i), paginate: { page: 1, limit: 1 } },
		});
	},
};

const create: Operation = {
	value: 'create',
	name: 'Create',
	action: 'Create a company',
	description: 'Create a company',
	properties: [
		{
			displayName: 'Type',
			name: 'type',
			type: 'options',
			options: [
				{ name: 'Company', value: 'COMPANY' },
				{ name: 'School', value: 'SCHOOL' },
			],
			default: 'COMPANY',
			required: true,
		},
		{ displayName: 'Company Name', name: 'company_name', type: 'string', required: true, default: '' },
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Other company fields, e.g. {"industry": "Software", "size": "11-50"}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/company', {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				type: this.getNodeParameter('type', i) as string,
				company_name: this.getNodeParameter('company_name', i) as string,
			},
		});
	},
};

const get: Operation = {
	value: 'get',
	name: 'Get',
	action: 'Get a company',
	description: 'Get a company by ID',
	properties: [idParam('Company ID')],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'GET', `/company/${id}`);
	},
};

const update: Operation = {
	value: 'update',
	name: 'Update',
	action: 'Update a company',
	description: 'Update a company',
	properties: [
		idParam('Company ID'),
		jsonParam('Fields (JSON)', 'updateFields', 'Fields to update, e.g. {"industry": "Retail"}', true),
	],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'PATCH', `/company/${id}`, {
			body: parseJsonObject(this, i, 'updateFields'),
		});
	},
};

const del: Operation = {
	value: 'delete',
	name: 'Delete',
	action: 'Delete a company',
	description: 'Delete a company',
	properties: [idParam('Company ID')],
	async run(i) {
		const id = encodeURIComponent(this.getNodeParameter('id', i) as string);
		return minotaurRequest(this, 'DELETE', `/company/${id}`);
	},
};

export const company: Resource = {
	value: 'company',
	name: 'Company',
	operations: [list, metadata, create, get, update, del],
};
