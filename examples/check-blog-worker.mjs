import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = JSON.parse(readFileSync(new URL('./blog-worker.n8n.json', import.meta.url), 'utf8'));

function runNode(name, input, upstream = {}) {
  const node = workflow.nodes.find(candidate => candidate.name === name);
  assert.ok(node?.parameters.jsCode, `Missing code node ${name}`);
  const run = new Function('$input', '$', node.parameters.jsCode);
  return run(
    { first: () => ({ json: input }) },
    key => ({ first: () => ({ json: upstream[key] }) }),
  )[0].json;
}

function modelResponse(content) {
  return {
    statusCode: 200,
    body: {
      model: 'qwen3:8b',
      done: true,
      message: { role: 'assistant', content: JSON.stringify(content) },
    },
  };
}

const eventId = '83011a7e-d3ba-4b36-9ed5-1b862d8bb111';
const leaseId = '67664bac-ba6e-495e-be39-1d955334339d';
const evidence = { id: 1, text: 'RelayGrid added a configurable retry window for undelivered webhooks.' };
const prepared = runNode('Prepare Blog', {
  result: {
    ok: true,
    claimed: true,
    event_id: eventId,
    lease_id: leaseId,
    context: {
      ok: true,
      event_id: eventId,
      source: 'rss:generic',
      kind: 'first_seen',
      coverage: 'rss_description',
      truncated: false,
      tag: 'RelayGrid · Webhook retries',
      title: 'Webhook retry window can be configured',
      evidence: [evidence],
    },
  },
});
assert.equal(prepared.ok, true);
assert.match(prepared.request.messages[0].content, /in English/);
assert.deepEqual(prepared.request.format.properties.evidence_ids.items.enum, [evidence.id]);

const englishDraft = {
  category: 'feature',
  importance: 3,
  summary_ua: 'RelayGrid added a configurable retry window for undelivered webhooks.',
  impact_ua: 'Teams may be able to align retries with their downstream availability windows.',
  recommendation_ua: 'Check the retry window on a staging endpoint.',
  expected_result_ua: 'Confirm that delivery retries stop at the configured time.',
  evidence_ids: [evidence.id],
};

function validate(content) {
  return runNode('Validate Blog', modelResponse(content), { 'Prepare Blog': prepared });
}

const accepted = validate(englishDraft);
assert.equal(accepted.ok, true);
assert.equal(accepted.event_id, eventId);
assert.equal(accepted.lease_id, leaseId);
assert.equal(accepted.payload.prompt_version, 'blog-v1-en');
assert.deepEqual(accepted.payload.evidence, [evidence]);
assert.equal(validate({ ...englishDraft, evidence_ids: [9] }).reason, 'evidence_id');
assert.equal(validate({ ...englishDraft, summary_ua: 'Звіт українською.' }).reason, 'analysis_text');

console.log('Passed English draft validation, evidence preservation and invalid response checks.');
