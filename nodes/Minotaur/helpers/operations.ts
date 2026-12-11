import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeProperties,
	INodePropertyOptions,
} from 'n8n-workflow';
import { toArray } from './request';

export interface Operation {
	value: string;
	name: string;
	action: string;
	description: string;
	properties: INodeProperties[];
	run: (this: IExecuteFunctions, i: number) => Promise<unknown>;
}

export interface Resource {
	value: string;
	name: string;
	operations: Operation[];
}

export function buildResourceProperties(resource: Resource): INodeProperties[] {
	const options: INodePropertyOptions[] = resource.operations.map((op) => ({
		name: op.name,
		value: op.value,
		action: op.action,
		description: op.description,
	}));

	const select: INodeProperties = {
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource.value] } },
		options,
		default: '',
	};
	select.default = options[0].value;

	const params = resource.operations.flatMap((op) =>
		op.properties.map((prop) => ({
			...prop,
			displayOptions: {
				...prop.displayOptions,
				show: {
					...prop.displayOptions?.show,
					resource: [resource.value],
					operation: [op.value],
				},
			},
		})),
	);

	return [select, ...params];
}

export function toExecutionData(response: unknown, i: number): INodeExecutionData[] {
	return toArray(response).map((entry) => ({
		json: (entry !== null && typeof entry === 'object' ? entry : { value: entry }) as IDataObject,
		pairedItem: { item: i },
	}));
}


export const idParam = (displayName: string, name = 'id'): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	required: true,
	default: '',
	description: 'UUID of the record',
});

export const jsonParam = (
	displayName: string,
	name: string,
	description: string,
	required = false,
): INodeProperties => ({
	displayName,
	name,
	type: 'json',
	required,
	default: '{}',
	description,
});

export const paginationParams: INodeProperties[] = [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		default: 50,
		required: true,
		description: 'Max number of results to return',
		typeOptions: { minValue: 1, maxValue: 1000 },
		displayOptions: { show: { returnAll: [false] } },
	},
];
