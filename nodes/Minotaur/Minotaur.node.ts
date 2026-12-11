import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import { toExecutionData } from './helpers/operations';
import { findOperation, properties } from './resources';

export class Minotaur implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Minotaur API',
		name: 'minotaur',
		icon: { light: 'file:../../icons/minotaur.svg', dark: 'file:../../icons/minotaur.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with the Minotaur API',
		defaults: {
			name: 'Minotaur API',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'minotaurApi', required: true }],
		properties,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const handler = findOperation(resource, operation);
				if (!handler) {
					throw new NodeOperationError(
						this.getNode(),
						`The operation "${operation}" is not supported for resource "${resource}"`,
						{ itemIndex: i },
					);
				}
				const response = await handler.run.call(this, i);
				returnData.push(...toExecutionData(response, i));
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: apiErrorMessage(error) }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, {
					itemIndex: i,
					message: apiErrorMessage(error),
				});
			}
		}

		return [returnData];
	}
}

/** The API describes failures in its body (e.g. "Allowed page sizes are: 10, 25, 50, 100"); n8n only shows a generic HTTP message. */
function apiErrorMessage(error: unknown): string {
	const e = error as {
		message?: string;
		description?: string;
		response?: { body?: { description?: string; title?: string; message?: string } };
		cause?: { response?: { data?: { description?: string; title?: string; message?: string } } };
	};
	const body = e.response?.body ?? e.cause?.response?.data;
	const detail = body?.description ?? body?.message ?? e.description;
	return detail ? `${e.message ?? 'Request failed'}: ${detail}` : (e.message ?? 'Request failed');
}
