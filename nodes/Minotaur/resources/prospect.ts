import type { INodeProperties } from 'n8n-workflow';
import { jsonParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest, parseJsonObject } from '../helpers/request';

const filtersParam = jsonParam(
	'Filters (JSON)',
	'filters',
	'Prospect filters, e.g. {"job_title": ["CTO"], "location_country": ["Colombia"]}',
);

const allContacts: INodeProperties = {
	displayName: 'All Contacts',
	name: 'all_contacts',
	type: 'boolean',
	default: false,
	description: 'Whether to include contacts you already own',
};

const getFilters: Operation = {
	value: 'getFilters',
	name: 'Search Filter Values',
	action: 'Search prospect filter values',
	description: 'Search the available values of a prospect filter',
	properties: [
		{
			displayName: 'Source',
			name: 'source',
			type: 'options',
			options: [
				{ name: 'First Name', value: 'first_name' },
				{ name: 'Job Company Industry', value: 'job_company_industry' },
				{ name: 'Job Company Name', value: 'job_company_name' },
				{ name: 'Job Title', value: 'job_title' },
				{ name: 'Last Name', value: 'last_name' },
				{ name: 'Location Country', value: 'location_country' },
				{ name: 'Location Locality', value: 'location_locality' },
				{ name: 'Location Region', value: 'location_region' },
			],
			default: 'job_title',
			required: true,
		},
		{ displayName: 'Search', name: 'search', type: 'string', required: true, default: '' },
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/prospect/filters', {
			body: {
				source: this.getNodeParameter('source', i) as string,
				search: this.getNodeParameter('search', i) as string,
			},
		});
	},
};

// The metadata endpoint only needs totals but still validates the page size: 10 is the smallest allowed.
const METADATA_PAGE_SIZE = 10;

const getMetadata: Operation = {
	value: 'getMetadata',
	name: 'Get Metadata',
	action: 'Get prospect metadata',
	description: 'Get totals for a prospect filter',
	properties: [filtersParam, allContacts],
	async run(i) {
		return minotaurRequest(this, 'POST', '/prospect/metadata', {
			body: {
				filters: parseJsonObject(this, i, 'filters'),
				paginate: { page: 1, limit: METADATA_PAGE_SIZE },
				all_contacts: this.getNodeParameter('all_contacts', i) as boolean,
			},
		});
	},
};

const list: Operation = {
	value: 'list',
	name: 'Get Many',
	action: 'Get many prospects',
	description: 'List prospects matching the filters',
	properties: [...paginationParams, filtersParam, allContacts],
	async run(i) {
		return listPaginated(this, i, '/prospect/list', {
			filters: parseJsonObject(this, i, 'filters'),
			all_contacts: this.getNodeParameter('all_contacts', i) as boolean,
		});
	},
};

export const prospect: Resource = {
	value: 'prospect',
	name: 'Prospect',
	operations: [getFilters, getMetadata, list],
};
