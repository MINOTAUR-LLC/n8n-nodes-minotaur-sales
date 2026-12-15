import type { INodeProperties } from 'n8n-workflow';
import { buildResourceProperties, type Operation, type Resource } from '../helpers/operations';
import { call, meeting, note, task } from './activity';
import { company } from './company';
import { contact } from './contact';
import { customer } from './customer';
import { list } from './list';
import { opportunity } from './opportunity';
import { pipeline } from './pipeline';
import { product } from './product';
import { prospect } from './prospect';
import { user } from './user';

export const resources: Resource[] = [
	contact,
	list,
	company,
	product,
	opportunity,
	pipeline,
	customer,
	prospect,
	user,
	note,
	task,
	call,
	meeting,
];

export const properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: resources.map((r) => ({ name: r.name, value: r.value })),
		// eslint-disable-next-line n8n-nodes-base/node-param-default-wrong-for-options -- options are built from `resources`, the lint cannot see 'contact' among them
		default: 'contact',
	},
	...resources.flatMap(buildResourceProperties),
];

export function findOperation(resource: string, operation: string): Operation | undefined {
	return resources.find((r) => r.value === resource)?.operations.find((o) => o.value === operation);
}
