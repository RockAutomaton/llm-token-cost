import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateTokens, estimateCostReport } from '../dist/estimator.js';

test('estimateTokens uses deterministic ~4 chars/token heuristic', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcdefghijkl'), 3);
});

test('estimateCostReport computes scaling costs across models', () => {
  const prompt = 'x'.repeat(4000); // 1,000 input tokens
  const report = estimateCostReport(prompt, { outputTokens: 500, calls: 10_000 });
  assert.equal(report.estimatedInputTokens, 1000);
  assert.equal(report.outputTokens, 500);
  assert.ok(report.models.length >= 5);

  const claude = report.models.find((m) => m.provider === 'Anthropic');
  assert.ok(claude);
  // 1k * $3/M + 500 * $15/M = $0.003 + $0.0075 = $0.0105/call -> $10.50 / 1k calls
  assert.equal(claude.costPer1kUsd, 10.5);
  assert.equal(claude.costPer10kUsd, 105);
  assert.equal(claude.costPer100kUsd, 1050);
  assert.equal(claude.contextPct, 0.5);
});
