import type { IDataObject, INodeProperties } from 'n8n-workflow';
import { idParam, jsonParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest, parseJsonObject } from '../helpers/request';

const enc = (v: unknown) => encodeURIComponent(v as string);

const fieldsParam = (example: string): INodeProperties =>
	jsonParam('Fields (JSON)', 'fields', `Request body, e.g. ${example}`);

interface ActivityConfig {
	value: string;
	name: string;
	plural: string;
	path: string;
	createExample: string;
	/** Parent entity used by the list and create operations. */
	listBy: { value: string; name: string; path: (id: string) => string; param: string }[];
	extra?: Operation[];
}

function buildActivity(cfg: ActivityConfig): Resource {
	const create: Operation = {
		value: 'create',
		name: 'Create',
		action: `Create a ${cfg.name.toLowerCase()}`,
		description: `Create a ${cfg.name.toLowerCase()} as the API key owner`,
		properties: [fieldsParam(cfg.createExample)],
		async run(i) {
			return minotaurRequest(this, 'POST', cfg.path, { body: parseJsonObject(this, i, 'fields') });
		},
	};
	const get: Operation = {
		value: 'get',
		name: 'Get',
		action: `Get a ${cfg.name.toLowerCase()}`,
		description: `Get a ${cfg.name.toLowerCase()} by ID`,
		properties: [idParam(`${cfg.name} ID`)],
		async run(i) {
			return minotaurRequest(this, 'GET', `${cfg.path}/${enc(this.getNodeParameter('id', i))}`);
		},
	};
	const update: Operation = {
		value: 'update',
		name: 'Update',
		action: `Update a ${cfg.name.toLowerCase()}`,
		description: `Update a ${cfg.name.toLowerCase()}`,
		properties: [idParam(`${cfg.name} ID`), fieldsParam('{"description": "Updated"}')],
		async run(i) {
			return minotaurRequest(this, 'PATCH', `${cfg.path}/${enc(this.getNodeParameter('id', i))}`, {
				body: parseJsonObject(this, i, 'fields'),
			});
		},
	};
	const del: Operation = {
		value: 'delete',
		name: 'Delete',
		action: `Delete a ${cfg.name.toLowerCase()}`,
		description: `Delete a ${cfg.name.toLowerCase()}`,
		properties: [idParam(`${cfg.name} ID`)],
		async run(i) {
			return minotaurRequest(this, 'DELETE', `${cfg.path}/${enc(this.getNodeParameter('id', i))}`);
		},
	};
	const ops: Operation[] = [create, get, update, del];

	for (const by of cfg.listBy) {
		ops.push({
			value: by.value,
			name: by.name,
			action: `Get many ${cfg.plural} ${by.name.toLowerCase()}`,
			description: `List ${cfg.plural} ${by.name.toLowerCase()}`,
			properties: [idParam(by.param === 'contact_id' ? 'Contact ID' : 'Opportunity ID', 'parentId'), ...paginationParams],
			async run(i) {
				return listPaginated(this, i, by.path(enc(this.getNodeParameter('parentId', i))), {}, null);
			},
		});
	}
	return { value: cfg.value, name: cfg.name, operations: [...ops, ...(cfg.extra ?? [])] };
}

export const note: Resource = {
	value: 'note',
	name: 'Note',
	operations: [
		{
			value: 'create',
			name: 'Create',
			action: 'Create a note',
			description: 'Create a note on a contact, company or opportunity',
			properties: [fieldsParam('{"title": "Note", "entity": "CONTACT", "entity_id": "<uuid>", "content": "Text"}')],
			async run(i) {
				return minotaurRequest(this, 'POST', '/notes', { body: parseJsonObject(this, i, 'fields') });
			},
		},
		{
			value: 'getMany',
			name: 'Get Many',
			action: 'Get many notes of an entity',
			description: 'List the notes of a contact, company or opportunity',
			properties: [
				{
					displayName: 'Entity',
					name: 'entity',
					type: 'options',
					options: [
						{ name: 'Contact', value: 'CONTACT' },
						{ name: 'Company', value: 'COMPANY' },
						{ name: 'Opportunity', value: 'OPPORTUNITY' },
					],
					default: 'CONTACT',
				},
				idParam('Entity ID', 'entity_id'),
			],
			async run(i) {
				return minotaurRequest(this, 'POST', '/notes/list-entity', {
					body: {
						entity: this.getNodeParameter('entity', i) as string,
						entity_id: this.getNodeParameter('entity_id', i) as string,
					},
				});
			},
		},
		{
			value: 'get',
			name: 'Get',
			action: 'Get a note',
			description: 'Get a note by ID',
			properties: [idParam('Note ID')],
			async run(i) {
				return minotaurRequest(this, 'GET', `/notes/${enc(this.getNodeParameter('id', i))}`);
			},
		},
		{
			value: 'update',
			name: 'Update',
			action: 'Update a note',
			description: 'Update the title, content or date of a note',
			properties: [idParam('Note ID'), fieldsParam('{"title": "New title", "content": "New text"}')],
			async run(i) {
				return minotaurRequest(this, 'PATCH', `/notes/${enc(this.getNodeParameter('id', i))}`, {
					body: parseJsonObject(this, i, 'fields'),
				});
			},
		},
		{
			value: 'delete',
			name: 'Delete',
			action: 'Delete a note',
			description: 'Delete a note',
			properties: [idParam('Note ID')],
			async run(i) {
				return minotaurRequest(this, 'DELETE', `/notes/${enc(this.getNodeParameter('id', i))}`);
			},
		},
	],
};

const byContact = (path: string) => ({
	value: 'getManyByContact',
	name: 'Get Many by Contact',
	param: 'contact_id',
	path: (id: string) => `${path}/list/contact/${id}`,
});
const byOpportunity = (path: string) => ({
	value: 'getManyByOpportunity',
	name: 'Get Many by Opportunity',
	param: 'opportunity_id',
	path: (id: string) => `${path}/list/opportunity/${id}`,
});

const taskStatus: Operation = {
	value: 'updateStatus',
	name: 'Update Status',
	action: 'Update the status of a task',
	description: 'Change the status of a task, e.g. COMPLETED',
	properties: [
		idParam('Task ID'),
		{ displayName: 'Status', name: 'status', type: 'string', required: true, default: 'COMPLETED' },
	],
	async run(i) {
		return minotaurRequest(this, 'PATCH', `/tasks/${enc(this.getNodeParameter('id', i))}/status`, {
			body: { status: this.getNodeParameter('status', i) as string } as IDataObject,
		});
	},
};

export const task = buildActivity({
	value: 'task',
	name: 'Task',
	plural: 'tasks',
	path: '/tasks',
	createExample: '{"contact_ids": ["<uuid>"], "description": "Call back", "assignee_id": "<uuid>", "estimated_close_date": "2026-12-31T10:00:00.000Z"}',
	listBy: [byContact('/tasks'), byOpportunity('/tasks')],
	extra: [taskStatus],
});

export const call = buildActivity({
	value: 'call',
	name: 'Call',
	plural: 'calls',
	path: '/calls',
	createExample: '{"contact_ids": ["<uuid>"], "started_at": "2026-12-08T10:00:00.000Z", "ended_at": "2026-12-08T10:05:00.000Z", "duration_seconds": 300, "notes": "Follow-up"}',
	listBy: [byContact('/calls'), byOpportunity('/calls')],
});

const meetingBase = buildActivity({
	value: 'meeting',
	name: 'Meeting',
	plural: 'meetings',
	path: '/meetings',
	createExample: '{"assignee_id": "<uuid>", "meeting_title": "Follow-up", "start_date": "2026-12-20", "start_time": "2026-12-20T10:00:00.000Z", "end_time": "2026-12-20T11:00:00.000Z"}',
	listBy: [],
});

// Meetings are created per contact or per opportunity, and listed per contact with GET.
export const meeting: Resource = {
	...meetingBase,
	operations: [
		{
			value: 'createForContact',
			name: 'Create for Contact',
			action: 'Create a meeting for a contact',
			description: 'Create a meeting with a contact',
			properties: [idParam('Contact ID', 'parentId'), fieldsParam('{"assignee_id": "<uuid>", "meeting_title": "Follow-up", "start_date": "2026-12-20", "start_time": "2026-12-20T10:00:00.000Z", "end_time": "2026-12-20T11:00:00.000Z"}')],
			async run(i) {
				return minotaurRequest(this, 'POST', `/meetings/${enc(this.getNodeParameter('parentId', i))}`, {
					body: parseJsonObject(this, i, 'fields'),
				});
			},
		},
		{
			value: 'createForOpportunity',
			name: 'Create for Opportunity',
			action: 'Create a meeting for an opportunity',
			description: 'Create a meeting of an opportunity',
			properties: [idParam('Opportunity ID', 'parentId'), fieldsParam('{"assignee_id": "<uuid>", "meeting_title": "Review", "start_date": "2026-12-20", "start_time": "2026-12-20T10:00:00.000Z", "end_time": "2026-12-20T11:00:00.000Z"}')],
			async run(i) {
				return minotaurRequest(this, 'POST', `/meetings/opportunity/${enc(this.getNodeParameter('parentId', i))}`, {
					body: parseJsonObject(this, i, 'fields'),
				});
			},
		},
		{
			value: 'getManyByContact',
			name: 'Get Many by Contact',
			action: 'Get many meetings of a contact',
			description: 'List the meetings of a contact',
			properties: [idParam('Contact ID', 'parentId')],
			async run(i) {
				return minotaurRequest(this, 'GET', `/meetings/by-contact/${enc(this.getNodeParameter('parentId', i))}`);
			},
		},
		...meetingBase.operations.filter((o) => ['get', 'update', 'delete'].includes(o.value)),
	],
};
