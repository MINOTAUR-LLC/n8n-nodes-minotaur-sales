import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

export const DEFAULT_BASE_URL = 'https://api.minotaursales.io';
export const API_PREFIX = '/api/ext';
const PAGE_SIZE = 100;

export type ApiContext = IExecuteFunctions;

export interface RequestOptions {
	body?: IDataObject;
	qs?: IDataObject;
}

/** Remove trailing slashes so `baseUrl + path` never produces `//`. */
export function normalizeBaseUrl(baseUrl: string | undefined): string {
	return (baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
}

export async function minotaurRequest(
	ctx: ApiContext,
	method: IHttpRequestMethods,
	path: string,
	options: RequestOptions = {},
): Promise<unknown> {
	const credentials = await ctx.getCredentials('minotaurApi');
	const request: IHttpRequestOptions = {
		method,
		url: `${normalizeBaseUrl(credentials.baseUrl as string | undefined)}${API_PREFIX}${path}`,
		json: true,
	};
	if (options.body !== undefined) request.body = options.body;
	if (options.qs !== undefined) request.qs = options.qs;
	return ctx.helpers.httpRequestWithAuthentication.call(ctx, 'minotaurApi', request);
}

/** Split a comma/newline separated string into trimmed, non-empty values. */
export function splitList(value: unknown): string[] {
	if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
	if (typeof value !== 'string') return [];
	return value
		.split(/[,\n]/)
		.map((v) => v.trim())
		.filter(Boolean);
}

/** Build `{ field: string[] }` from string parameters, omitting empty ones. */
export function buildListFilters(ctx: ApiContext, i: number, fields: string[]): IDataObject {
	const filters: IDataObject = {};
	for (const field of fields) {
		const values = splitList(ctx.getNodeParameter(field, i, ''));
		if (values.length > 0) filters[field] = values;
	}
	return filters;
}

/** Parse a JSON parameter (object) and fail with a clear message. */
export function parseJsonObject(ctx: ApiContext, i: number, name: string): IDataObject {
	const raw = ctx.getNodeParameter(name, i, {}) as unknown;
	if (raw === '' || raw === undefined || raw === null) return {};
	let value = raw;
	if (typeof raw === 'string') {
		try {
			value = JSON.parse(raw);
		} catch {
			throw new NodeOperationError(ctx.getNode(), `"${name}" is not valid JSON`, { itemIndex: i });
		}
	}
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new NodeOperationError(ctx.getNode(), `"${name}" must be a JSON object`, {
			itemIndex: i,
		});
	}
	return value as IDataObject;
}

/** Parse a JSON parameter that must be a non-empty array. */
export function parseJsonArray(ctx: ApiContext, i: number, name: string): IDataObject[] {
	const raw = ctx.getNodeParameter(name, i, []) as unknown;
	let value = raw;
	if (typeof raw === 'string') {
		try {
			value = JSON.parse(raw);
		} catch {
			throw new NodeOperationError(ctx.getNode(), `"${name}" is not valid JSON`, { itemIndex: i });
		}
	}
	if (!Array.isArray(value) || value.length === 0) {
		throw new NodeOperationError(ctx.getNode(), `"${name}" must be a non-empty JSON array`, {
			itemIndex: i,
		});
	}
	return value as IDataObject[];
}

/**
 * POST a paginated list endpoint. With `returnAll` it walks pages of PAGE_SIZE
 * until a short page is returned; otherwise it sends a single page of `limit`.
 */
export async function listPaginated(
	ctx: ApiContext,
	i: number,
	path: string,
	body: IDataObject,
	paginateKey: string | null = 'paginate',
): Promise<unknown[]> {
	// `null` puts page/limit at the body root (used by /list-contact/list).
	const withPage = (page: number, limit: number): IDataObject =>
		paginateKey === null ? { ...body, page, limit } : { ...body, [paginateKey]: { page, limit } };

	const returnAll = ctx.getNodeParameter('returnAll', i, false) as boolean;
	if (!returnAll) {
		const limit = ctx.getNodeParameter('limit', i, 50) as number;
		const response = await minotaurRequest(ctx, 'POST', path, {
			body: withPage(1, limit),
		});
		return toArray(response);
	}

	const all: unknown[] = [];
	for (let page = 1; ; page++) {
		const response = toArray(
			await minotaurRequest(ctx, 'POST', path, {
				body: withPage(page, PAGE_SIZE),
			}),
		);
		all.push(...response);
		if (response.length < PAGE_SIZE) break;
	}
	return all;
}

export function toArray(response: unknown): unknown[] {
	if (Array.isArray(response)) return response;
	if (response && typeof response === 'object') {
		const data = (response as IDataObject).data;
		if (Array.isArray(data)) return data;
		return [response];
	}
	return response === undefined || response === null ? [] : [response];
}
