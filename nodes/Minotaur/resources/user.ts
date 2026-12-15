import type { Operation, Resource } from '../helpers/operations';
import { minotaurRequest } from '../helpers/request';

const getMany: Operation = {
	value: 'getMany',
	name: 'Get Many',
	action: 'Get many users',
	description: 'List the users contacts can be assigned to (use the ID as assigned_to)',
	properties: [
		{
			displayName: 'Exclude Myself',
			name: 'excludeSelf',
			type: 'boolean',
			default: false,
			description: 'Whether to leave the API key owner out of the result',
		},
	],
	async run(i) {
		return minotaurRequest(this, 'GET', '/users', {
			qs: { exclude_self: this.getNodeParameter('excludeSelf', i, false) as boolean },
		});
	},
};

export const user: Resource = {
	value: 'user',
	name: 'User',
	operations: [getMany],
};
