#!/usr/bin/env node
import fs from 'node:fs';
import { estimateCostReport } from './estimator.js';

function readStdin(): string {
  if (process.stdin.isTTY) return '';
  return fs.readFileSync(0, 'utf8');
}

function main(): number {
  const args = process.argv.slice(2);
  let text = '';
  let outputTokens = 300;
  let calls = 10_000;
  let cacheHitPct = 0;
  let customIn: number | undefined;
  let customOut: number | undefined;
  let asJson = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log(
        'usage: llm-token-cost [--text <str> | --file <path>] [--output-tokens 300] [--cache-hit 0] [--input-rate <usd>] [--output-rate <usd>] [--calls 10000] [--json]'
      );
      return 0;
    } else if (arg === '--json') {
      asJson = true;
    } else if (arg === '--text' && i + 1 < args.length) {
      text = args[++i] ?? '';
    } else if (arg === '--file' && i + 1 < args.length) {
      text = fs.readFileSync(args[++i] ?? '', 'utf8');
    } else if (arg === '--output-tokens' && i + 1 < args.length) {
      outputTokens = Number(args[++i]);
    } else if (arg === '--cache-hit' && i + 1 < args.length) {
      cacheHitPct = Number(args[++i]);
    } else if (arg === '--input-rate' && i + 1 < args.length) {
      customIn = Number(args[++i]);
    } else if (arg === '--output-rate' && i + 1 < args.length) {
      customOut = Number(args[++i]);
    } else if (arg === '--calls' && i + 1 < args.length) {
      calls = Number(args[++i]);
    }
  }

  if (!text) text = readStdin();
  if (!text.trim()) {
    console.error('error: provide input via --text, --file, or stdin');
    return 2;
  }

  const report = estimateCostReport(text, {
    outputTokens,
    calls,
    cacheHitPct,
    customInputPerMillionUsd: customIn,
    customOutputPerMillionUsd: customOut,
  });

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  console.log(
    `Chars: ${report.chars} | Words: ${report.words} | Est. input tokens: ~${report.estimatedInputTokens} | Output tokens: ${report.outputTokens} | Cache hit: ${report.cacheHitPct}%`
  );
  console.log(`Pricing source: ${report.pricingSource} (${report.pricingSyncedAt.slice(0, 10)})`);
  console.log('');
  console.log(`${'MODEL'.padEnd(22)} ${'IN/CACHE/OUT'.padEnd(22)} ${'CTX %'.padEnd(9)} ${'1K'.padEnd(10)} ${'10K'.padEnd(10)} ${'100K'}`);
  console.log('-'.repeat(84));
  for (const row of report.models) {
    const cacheStr = row.cacheReadPerMillionUsd === null ? '—' : `$${row.cacheReadPerMillionUsd}`;
    const rate = `$${row.inputPerMillionUsd}/${cacheStr}/$${row.outputPerMillionUsd}`;
    console.log(
      `${row.model.padEnd(22)} ${rate.padEnd(22)} ${(row.contextPct.toFixed(2) + '%').padEnd(9)} ${('$' + row.costPer1kUsd.toFixed(2)).padEnd(10)} ${('$' + row.costPer10kUsd.toFixed(2)).padEnd(10)} $${row.costPer100kUsd.toFixed(2)}`
    );
  }
  console.log(`\nNote: ${report.disclaimer}`);
  return 0;
}

process.exit(main());
