import { idParam, jsonParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest, parseJsonObject } from '../helpers/request';

const encId = (v: unknown) => encodeURIComponent(v as string);

const list: Operation = {
	value: 'list',
	name: 'Get Many',
	action: 'Get many products',
	description: 'List products',
	properties: [
		...paginationParams,
		{ displayName: 'Name', name: 'name', type: 'string', default: '', description: 'Filter by name' },
	],
	async run(i) {
		const name = this.getNodeParameter('name', i, '') as string;
		return listPaginated(this, i, '/products/list', name ? { name } : {});
	},
};

const create: Operation = {
	value: 'create',
	name: 'Create',
	action: 'Create a product',
	description: 'Create a product',
	properties: [
		{ displayName: 'Name', name: 'name', type: 'string', required: true, default: '' },
		{ displayName: 'Price', name: 'price', type: 'number', required: true, default: 0 },
		{ displayName: 'Unit', name: 'unit', type: 'string', required: true, default: '' },
		{
			displayName: 'Visibility',
			name: 'visibility',
			type: 'options',
			options: [
				{ name: 'Public', value: 'PUBLIC' },
				{ name: 'Private', value: 'PRIVATE' },
			],
			default: 'PUBLIC',
			required: true,
		},
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Optional fields, e.g. {"currency": "USD", "assigned_id": ["<uuid>"]}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/products', {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				name: this.getNodeParameter('name', i) as string,
				price: this.getNodeParameter('price', i) as number,
				unit: this.getNodeParameter('unit', i) as string,
				visibility: this.getNodeParameter('visibility', i) as string,
			},
		});
	},
};

const get: Operation = {
	value: 'get',
	name: 'Get',
	action: 'Get a product',
	description: 'Get a product by ID',
	properties: [idParam('Product ID')],
	async run(i) {
		return minotaurRequest(this, 'GET', `/products/${encId(this.getNodeParameter('id', i))}`);
	},
};

const update: Operation = {
	value: 'update',
	name: 'Update',
	action: 'Update a product',
	description: 'Update a product',
	properties: [
		idParam('Product ID'),
		jsonParam('Fields (JSON)', 'updateFields', 'Fields to update, e.g. {"price": 120}', true),
	],
	async run(i) {
		return minotaurRequest(this, 'PATCH', `/products/${encId(this.getNodeParameter('id', i))}`, {
			body: parseJsonObject(this, i, 'updateFields'),
		});
	},
};

const del: Operation = {
	value: 'delete',
	name: 'Delete',
	action: 'Delete a product',
	description: 'Delete a product',
	properties: [idParam('Product ID')],
	async run(i) {
		return minotaurRequest(this, 'DELETE', `/products/${encId(this.getNodeParameter('id', i))}`);
	},
};

export const product: Resource = {
	value: 'product',
	name: 'Product',
	operations: [list, create, get, update, del],
};
