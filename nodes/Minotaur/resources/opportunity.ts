import { idParam, jsonParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest, parseJsonObject } from '../helpers/request';

const encId = (v: unknown) => encodeURIComponent(v as string);

const list: Operation = {
	value: 'list',
	name: 'Get Many',
	action: 'Get many opportunities',
	description: 'List opportunities',
	properties: [
		...paginationParams,
		jsonParam('Filters (JSON)', 'filters', 'Extra list filters accepted by the API'),
	],
	async run(i) {
		return listPaginated(this, i, '/opportunities/list', parseJsonObject(this, i, 'filters'));
	},
};

const create: Operation = {
	value: 'create',
	name: 'Create',
	action: 'Create an opportunity',
	description: 'Create an opportunity',
	properties: [
		jsonParam(
			'Body (JSON)',
			'body',
			'Required: name, contacts_ids[], estimated_closing_date, close_date, priority, user_id_assigned, stage_id, products[]. Optional: description, company_id, source_id, parent_id',
			true,
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/opportunities', { body: parseJsonObject(this, i, 'body') });
	},
};

const get: Operation = {
	value: 'get',
	name: 'Get',
	action: 'Get an opportunity',
	description: 'Get an opportunity by ID',
	properties: [idParam('Opportunity ID')],
	async run(i) {
		return minotaurRequest(this, 'GET', `/opportunities/${encId(this.getNodeParameter('id', i))}`);
	},
};

const update: Operation = {
	value: 'update',
	name: 'Update',
	action: 'Update an opportunity',
	description: 'Update an opportunity',
	properties: [
		idParam('Opportunity ID'),
		jsonParam('Fields (JSON)', 'updateFields', 'Fields to update, e.g. {"priority": "HIGH"}', true),
	],
	async run(i) {
		return minotaurRequest(this, 'PATCH', `/opportunities/${encId(this.getNodeParameter('id', i))}`, {
			body: parseJsonObject(this, i, 'updateFields'),
		});
	},
};

const del: Operation = {
	value: 'delete',
	name: 'Delete',
	action: 'Delete an opportunity',
	description: 'Delete an opportunity',
	properties: [idParam('Opportunity ID')],
	async run(i) {
		return minotaurRequest(this, 'DELETE', `/opportunities/${encId(this.getNodeParameter('id', i))}`);
	},
};

const changeStage: Operation = {
	value: 'changeStage',
	name: 'Change Stage',
	action: 'Move an opportunity to another stage',
	description: 'Move an opportunity; a WIN or LOST stage closes it, an open stage reopens it',
	properties: [idParam('Opportunity ID'), idParam('Stage ID', 'stage_id')],
	async run(i) {
		return minotaurRequest(
			this,
			'PATCH',
			`/opportunities/${encId(this.getNodeParameter('id', i))}/change-stage`,
			{ body: { stage_id: this.getNodeParameter('stage_id', i) as string } },
		);
	},
};

export const opportunity: Resource = {
	value: 'opportunity',
	name: 'Opportunity',
	operations: [list, create, get, update, del, changeStage],
};
