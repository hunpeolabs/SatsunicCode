import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { parsers } from 'prettier/plugins/typescript';
const workflow = parse(await readFile(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8'));
// Interpret only the expression nodes used by these two reviewed guards. No eval.
function evaluate(expression, context) {
  const program = parsers.typescript.parse(`(${expression})`, { filepath: 'guard.ts' });
  function value(node) {
    switch (node.type) {
      case 'StringLiteral': case 'BooleanLiteral': case 'Literal':
        assert.ok(['string', 'boolean'].includes(typeof node.value)); return node.value;
      case 'Identifier': return context[node.name];
      case 'ParenthesizedExpression': return value(node.expression);
      case 'MemberExpression':
        assert.equal(node.computed, false);
        return value(node.object)?.[node.property.name];
      case 'CallExpression':
        assert.equal(node.callee.type, 'Identifier');
        assert.ok(['always', 'cancelled'].includes(node.callee.name));
        assert.equal(node.arguments.length, 0);
        return context[node.callee.name]();
      case 'UnaryExpression': assert.equal(node.operator, '!'); return !value(node.argument);
      case 'BinaryExpression': assert.equal(node.operator, '=='); return value(node.left) === value(node.right);
      case 'LogicalExpression':
        if (node.operator === '&&') return value(node.left) && value(node.right);
        assert.equal(node.operator, '||'); return value(node.left) || value(node.right);
      default: throw Error(`UNSUPPORTED_GUARD_NODE_${node.type}`);
    }
  }
  return value(program.body[0].expression);
}
const context = stage => ({
  always: () => true, cancelled: () => false,
  github: { event_name: 'workflow_dispatch', ref: 'refs/heads/main' },
  inputs: { stage }, needs: {
    verify: { result: 'success' }, candidate: { result: 'success' },
    policy: { result: 'success', outputs: { mode: 'bootstrap' } },
    'e2e-aggregate': { result: 'skipped' },
  },
});
for (const [job, stage] of [['bootstrap-qualification', 'qualify-bootstrap'], ['production', 'deploy-bootstrap']]) {
  test(`${job} permits only successful retained parents and the exact authorized stage`, () => {
    const expression = workflow.jobs[job].if;
    assert.match(expression, /^always\(\) && !cancelled\(\)/);
    assert.equal(evaluate(expression, context(stage)), true);
    for (const parent of ['verify', 'candidate', 'policy']) for (const status of ['failure', 'cancelled', 'skipped']) {
      const c = context(stage); c.needs[parent].result = status;
      assert.equal(evaluate(expression, c), false, `${parent}:${status}`);
    }
    const cancelled = context(stage); cancelled.cancelled = () => true;
    assert.equal(evaluate(expression, cancelled), false);
    for (const mutate of [
      c => { c.inputs.stage = 'prepare'; }, c => { c.github.ref = 'refs/heads/other'; },
      c => { c.github.event_name = 'pull_request'; }, c => { c.needs.policy.outputs.mode = 'prepare'; },
    ]) { const c = context(stage); mutate(c); assert.equal(evaluate(expression, c), false); }
  });
}
test('automatic production still requires successful retained parents and automatic policy', () => {
  const c = context('prepare'); c.github.event_name = 'push';
  assert.equal(evaluate(workflow.jobs.production.if, c), false);
  c.needs.policy.outputs.mode = 'automatic';
  assert.equal(evaluate(workflow.jobs.production.if, c), true);
  c.needs.candidate.result = 'failure';
  assert.equal(evaluate(workflow.jobs.production.if, c), false);
  assert.doesNotMatch(workflow.jobs.publish.if, /always\(|defer_e2e|e2e-deferred/);
});
