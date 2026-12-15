import { idParam, jsonParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest, parseJsonObject, splitList } from '../helpers/request';
import { buildContactFilters, contactFilterProperties } from './contact';

const visibility = {
	displayName: 'Visibility',
	name: 'visibility',
	type: 'options' as const,
	options: [
		{ name: 'Public', value: 'PUBLIC' },
		{ name: 'Private', value: 'PRIVATE' },
	],
	default: 'PRIVATE',
	required: true,
};

const encId = (v: unknown) => encodeURIComponent(v as string);

const create: Operation = {
	value: 'create',
	name: 'Create',
	action: 'Create a list',
	description: 'Create a contact list',
	properties: [
		{ displayName: 'Name', name: 'name', type: 'string', required: true, default: '' },
		visibility,
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Optional fields, e.g. {"description": "Q1 leads", "owner_id": "<uuid>"}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/list-contact', {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				name: this.getNodeParameter('name', i) as string,
				visibility: this.getNodeParameter('visibility', i) as string,
			},
		});
	},
};

const getMany: Operation = {
	value: 'getMany',
	name: 'Get Many',
	action: 'Get many lists',
	description: 'List contact lists',
	properties: [
		...paginationParams,
		{
			displayName: 'Name',
			name: 'name',
			type: 'string',
			default: '',
			description: 'Filter lists by name',
		},
	],
	async run(i) {
		const name = this.getNodeParameter('name', i, '') as string;
		return listPaginated(this, i, '/list-contact/list', name ? { where: [{ field: 'name', value: name }] } : {}, null);
	},
};

const update: Operation = {
	value: 'update',
	name: 'Update',
	action: 'Update a list',
	description: 'Update a contact list',
	properties: [
		idParam('List ID'),
		{ displayName: 'Name', name: 'name', type: 'string', required: true, default: '' },
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Optional fields, e.g. {"description": "Updated"}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'PATCH', `/list-contact/${encId(this.getNodeParameter('id', i))}`, {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				name: this.getNodeParameter('name', i) as string,
			},
		});
	},
};

const del: Operation = {
	value: 'delete',
	name: 'Delete',
	action: 'Delete a list',
	description: 'Delete a contact list',
	properties: [idParam('List ID')],
	async run(i) {
		return minotaurRequest(this, 'DELETE', `/list-contact/${encId(this.getNodeParameter('id', i))}`);
	},
};

const duplicate: Operation = {
	value: 'duplicate',
	name: 'Duplicate',
	action: 'Duplicate a list',
	description: 'Duplicate a list with its contacts',
	properties: [
		idParam('List ID', 'list_id'),
		{ displayName: 'New Name', name: 'new_name', type: 'string', required: true, default: '' },
		jsonParam(
			'Additional Fields (JSON)',
			'additionalFields',
			'Optional fields, e.g. {"description": "Copy", "visibility": "PRIVATE"}',
		),
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/list-contact/duplicate', {
			body: {
				...parseJsonObject(this, i, 'additionalFields'),
				list_id: this.getNodeParameter('list_id', i) as string,
				new_name: this.getNodeParameter('new_name', i) as string,
			},
		});
	},
};

const verifyContacts: Operation = {
	value: 'verifyContacts',
	name: 'Verify Contacts',
	action: 'Verify the contacts of a list',
	description: 'Start email verification for pending contacts of a list (consumes credits)',
	properties: [idParam('List ID')],
	async run(i) {
		return minotaurRequest(
			this,
			'POST',
			`/list-contact/verify-contacts/${encId(this.getNodeParameter('id', i))}`,
		);
	},
};

const getContacts: Operation = {
	value: 'getContacts',
	name: 'Get Contacts',
	action: 'Get the contacts of a list',
	description: 'List the contacts that belong to a list',
	properties: [idParam('List ID'), ...paginationParams, ...contactFilterProperties],
	async run(i) {
		return listPaginated(
			this,
			i,
			`/list-contact-details/contacts/${encId(this.getNodeParameter('id', i))}`,
			{ filters: buildContactFilters(this, i) },
		);
	},
};

const addContacts: Operation = {
	value: 'addContacts',
	name: 'Add Contacts',
	action: 'Add contacts to a list',
	description: 'Add existing contacts to a list (also copies them from another list)',
	properties: [
		idParam('List ID', 'list_id'),
		{
			displayName: 'Contact IDs',
			name: 'contact_ids',
			type: 'string',
			required: true,
			default: '',
			description: 'Contact UUIDs, comma-separated',
		},
	],
	async run(i) {
		return minotaurRequest(this, 'POST', '/list-contact-details/add-contacts', {
			body: {
				list_id: this.getNodeParameter('list_id', i) as string,
				contact_ids: splitList(this.getNodeParameter('contact_ids', i)),
			},
		});
	},
};

const detailIds = {
	displayName: 'List Contact Detail IDs',
	name: 'list_contacts_details_ids',
	type: 'string' as const,
	required: true,
	default: '',
	description: 'IDs of the list-contact relation (the "ID" returned by List > Get Contacts), comma-separated',
};

const removeContacts: Operation = {
	value: 'removeContacts',
	name: 'Remove Contacts',
	action: 'Remove contacts from a list',
	description: 'Remove contacts from a list without deleting them',
	properties: [idParam('List ID'), detailIds],
	async run(i) {
		return minotaurRequest(
			this,
			'POST',
			`/list-contact-details/remove-contacts/${encId(this.getNodeParameter('id', i))}`,
			{ body: { list_contacts_details_ids: splitList(this.getNodeParameter('list_contacts_details_ids', i)) } },
		);
	},
};

const moveContacts: Operation = {
	value: 'moveContacts',
	name: 'Move Contacts',
	action: 'Move contacts between lists',
	description: 'Move contacts from a source list to a target list',
	properties: [idParam('Source List ID', 'source_list_id'), idParam('Target List ID', 'target_list_id'), detailIds],
	async run(i) {
		return minotaurRequest(this, 'POST', '/list-contact-details/move-contacts', {
			body: {
				source_list_id: this.getNodeParameter('source_list_id', i) as string,
				target_list_id: this.getNodeParameter('target_list_id', i) as string,
				list_contacts_details_ids: splitList(this.getNodeParameter('list_contacts_details_ids', i)),
			},
		});
	},
};

export const list: Resource = {
	value: 'list',
	name: 'List',
	operations: [create, getMany, update, del, duplicate, verifyContacts, getContacts, addContacts, removeContacts, moveContacts],
};
