/* eslint-disable @typescript-eslint/no-explicit-any */
import type { IExecuteFunctions } from 'n8n-workflow';

export interface RecordedRequest {
	method: string;
	url: string;
	body?: any;
	qs?: any;
}

/**
 * Minimal IExecuteFunctions double: parameters come from `params`, every HTTP
 * call is recorded and answered by `respond`.
 */
export function mockContext(
	params: Record<string, unknown>,
	respond: (req: RecordedRequest) => unknown = () => ({ success: true }),
	options: { baseUrl?: string; continueOnFail?: boolean; items?: number } = {},
) {
	const requests: RecordedRequest[] = [];
	const ctx = {
		getInputData: () => Array.from({ length: options.items ?? 1 }, () => ({ json: {} })),
		getNodeParameter: (name: string, _i: number, fallback?: unknown) =>
			name in params ? params[name] : fallback,
		getNode: () => ({ name: 'Minotaur API', type: 'minotaur', typeVersion: 1 }),
		getCredentials: async () => ({ apiKey: 'k', baseUrl: options.baseUrl }),
		continueOnFail: () => options.continueOnFail ?? false,
		helpers: {
			httpRequestWithAuthentication: async (_cred: string, req: RecordedRequest) => {
				requests.push(req);
				return respond(req);
			},
		},
	} as unknown as IExecuteFunctions;
	return { ctx, requests };
}
