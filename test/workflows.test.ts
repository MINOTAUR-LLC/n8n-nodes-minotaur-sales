/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals */
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { findOperation } from '../nodes/Minotaur/resources';

interface WorkflowNode {
	name: string;
	type: string;
	parameters: Record<string, unknown>;
}

interface Workflow {
	nodes: WorkflowNode[];
	connections: Record<string, { main: Array<Array<{ node: string }>> }>;
}

const MINOTAUR_NODE = '@minotaur_sales/n8n-nodes-minotaur-sales.minotaur';
const dir = join(__dirname, '..', 'workflows');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('example workflows', () => {
	it('ships ten examples', () => {
		expect(files).toHaveLength(10);
	});

	describe.each(files)('%s', (file) => {
		const workflow = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Workflow;
		const names = workflow.nodes.map((n) => n.name);

		it('has unique node names and valid connections', () => {
			expect(new Set(names).size).toBe(names.length);
			for (const [from, outputs] of Object.entries(workflow.connections)) {
				expect(names).toContain(from);
				for (const target of outputs.main.flat()) {
					expect(names).toContain(target.node);
				}
			}
		});

		it('uses only existing Minotaur operations, with their required parameters and no unknown ones', () => {
			const minotaurNodes = workflow.nodes.filter((n) => n.type === MINOTAUR_NODE);
			expect(minotaurNodes.length).toBeGreaterThan(0);
			for (const node of minotaurNodes) {
				const { resource, operation, ...params } = node.parameters as Record<string, unknown>;
				const op = findOperation(String(resource), String(operation));
				expect(op).toBeDefined();
				const known = op!.properties.map((p) => p.name);
				expect(known).toEqual(expect.arrayContaining(Object.keys(params)));
				for (const p of op!.properties.filter((prop) => prop.required && !prop.displayOptions)) {
					expect(Object.keys(params)).toContain(p.name);
				}
			}
		});
	});
});
