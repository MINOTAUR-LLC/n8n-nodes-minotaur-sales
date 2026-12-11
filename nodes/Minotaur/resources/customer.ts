import type { Operation, Resource } from '../helpers/operations';
import { minotaurRequest } from '../helpers/request';

const getSummary: Operation = {
	value: 'getSummary',
	name: 'Get Summary',
	action: 'Get the account summary',
	description: 'Get the customer, its number of users and its subscription',
	properties: [],
	async run() {
		return minotaurRequest(this, 'GET', '/customer/summary');
	},
};

export const customer: Resource = {
	value: 'customer',
	name: 'Customer',
	operations: [getSummary],
};
