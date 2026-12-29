import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateTokens, estimateCostReport } from '../dist/estimator.js';

test('estimateTokens distinguishes prose from punctuation-dense JSON', () => {
  assert.equal(estimateTokens(''), 0);
  const prose = estimateTokens('The quick brown fox jumps over the lazy dog');
  const json = estimateTokens('{"a":1,"b":2,"c":3,"d":4,"e":5,"f":6,"g":7}');
  assert.ok(prose >= 8 && prose <= 12, `unexpected prose count: ${prose}`);
  assert.ok(json > prose * 2, `expected JSON (${json}) to tokenize denser than prose (${prose})`);
});

test('estimateCostReport applies cache-hit discounts and prepends custom rate', () => {
  const prompt = 'token '.repeat(1000); // ~1000 tokens
  const noCache = estimateCostReport(prompt, { outputTokens: 0, cacheHitPct: 0 });
  const halfCache = estimateCostReport(prompt, {
    outputTokens: 0,
    cacheHitPct: 50,
    customInputPerMillionUsd: 2.0,
    customOutputPerMillionUsd: 8.0,
  });

  assert.equal(halfCache.models[0].model, 'Custom Rate');
  const sonnetNoCache = noCache.models.find((m) => m.model.includes('Sonnet'));
  const sonnetHalfCache = halfCache.models.find((m) => m.model.includes('Sonnet'));
  assert.ok(sonnetNoCache && sonnetHalfCache);
  assert.ok(sonnetHalfCache.costPer10kUsd < sonnetNoCache.costPer10kUsd);
});
