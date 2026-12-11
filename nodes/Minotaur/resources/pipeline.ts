import { idParam, paginationParams, type Operation, type Resource } from '../helpers/operations';
import { listPaginated, minotaurRequest } from '../helpers/request';

const getMany: Operation = {
	value: 'getMany',
	name: 'Get Many',
	action: 'Get many pipelines',
	description: 'List active pipelines',
	properties: [],
	async run() {
		return minotaurRequest(this, 'GET', '/pipelines');
	},
};

const get: Operation = {
	value: 'get',
	name: 'Get',
	action: 'Get a pipeline',
	description: 'Get a pipeline by ID',
	properties: [idParam('Pipeline ID')],
	async run(i) {
		return minotaurRequest(
			this,
			'GET',
			`/pipelines/${encodeURIComponent(this.getNodeParameter('id', i) as string)}`,
		);
	},
};

const listStages: Operation = {
	value: 'listStages',
	name: 'Get Stages',
	action: 'Get the stages of a pipeline',
	description: 'List the stages of a pipeline',
	properties: [idParam('Pipeline ID', 'pipeline_id'), ...paginationParams],
	async run(i) {
		return listPaginated(this, i, '/stages/list', {
			pipeline_id: this.getNodeParameter('pipeline_id', i) as string,
		});
	},
};

export const pipeline: Resource = {
	value: 'pipeline',
	name: 'Pipeline',
	operations: [getMany, get, listStages],
};
