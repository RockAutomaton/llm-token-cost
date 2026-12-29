import { DEFAULT_MODELS, PRICING_SOURCE, PRICING_SYNCED_AT } from './generatedPricing.js';

export { DEFAULT_MODELS, PRICING_SOURCE, PRICING_SYNCED_AT };

export interface ModelPricing {
  id: string;
  label: string;
  provider: string;
  contextWindow: number;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  cacheReadPerMillionUsd: number | null;
}

export interface ModelCostRow {
  model: string;
  provider: string;
  contextWindow: number;
  inputPerMillionUsd: number;
  cacheReadPerMillionUsd: number | null;
  outputPerMillionUsd: number;
  contextPct: number;
  costPer1kUsd: number;
  costPer10kUsd: number;
  costPer100kUsd: number;
  selectedCallsCostUsd: number;
}

export interface TokenCostReport {
  chars: number;
  words: number;
  estimatedInputTokens: number;
  outputTokens: number;
  cacheHitPct: number;
  calls: number;
  pricingSyncedAt: string;
  pricingSource: string;
  models: ModelCostRow[];
  disclaimer: string;
}

/** Token-aware zero-dependency heuristic covering prose, numbers, and dense JSON/code punctuation. */
export function estimateTokens(text: string): number {
  if (!text.trim()) return 0;
  const chunks = text.match(/[A-Za-z]+|\d+|[^\sA-Za-z\d]/g) ?? [];
  let total = 0;
  for (const ch of chunks) {
    if (/^[A-Za-z]+$/.test(ch)) {
      total += ch.length <= 5 ? 1 : Math.ceil(ch.length / 4.2);
    } else if (/^\d+$/.test(ch)) {
      total += Math.ceil(ch.length / 2.5);
    } else {
      total += 0.85;
    }
  }
  return Math.max(1, Math.round(total));
}

export function estimateCostReport(
  text: string,
  options: {
    outputTokens?: number;
    calls?: number;
    cacheHitPct?: number;
    customInputPerMillionUsd?: number;
    customOutputPerMillionUsd?: number;
    models?: readonly ModelPricing[];
  } = {}
): TokenCostReport {
  const outputTokens = Math.max(0, Math.floor(options.outputTokens ?? 300));
  const calls = Math.max(1, Math.floor(options.calls ?? 10_000));
  const cacheHitPct = Math.min(95, Math.max(0, options.cacheHitPct ?? 0));
  const cacheFrac = cacheHitPct / 100;

  const baseModels = [...(options.models ?? DEFAULT_MODELS)];
  if (
    typeof options.customInputPerMillionUsd === 'number' &&
    typeof options.customOutputPerMillionUsd === 'number' &&
    Number.isFinite(options.customInputPerMillionUsd) &&
    Number.isFinite(options.customOutputPerMillionUsd)
  ) {
    baseModels.unshift({
      id: 'custom',
      label: 'Custom Rate',
      provider: 'Custom',
      contextWindow: 200_000,
      inputPerMillionUsd: options.customInputPerMillionUsd,
      outputPerMillionUsd: options.customOutputPerMillionUsd,
      cacheReadPerMillionUsd: null,
    });
  }

  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedInputTokens = estimateTokens(text);

  const rows: ModelCostRow[] = baseModels.map((m) => {
    const cacheRate =
      typeof m.cacheReadPerMillionUsd === 'number'
        ? m.cacheReadPerMillionUsd
        : m.inputPerMillionUsd;
    const effectiveIn = m.inputPerMillionUsd * (1 - cacheFrac) + cacheRate * cacheFrac;
    const perCall =
      (estimatedInputTokens / 1_000_000) * effectiveIn +
      (outputTokens / 1_000_000) * m.outputPerMillionUsd;
    const contextPct = Number(((estimatedInputTokens / m.contextWindow) * 100).toFixed(3));
    return {
      model: m.label,
      provider: m.provider,
      contextWindow: m.contextWindow,
      inputPerMillionUsd: m.inputPerMillionUsd,
      cacheReadPerMillionUsd: m.cacheReadPerMillionUsd,
      outputPerMillionUsd: m.outputPerMillionUsd,
      contextPct,
      costPer1kUsd: Number((perCall * 1_000).toFixed(4)),
      costPer10kUsd: Number((perCall * 10_000).toFixed(2)),
      costPer100kUsd: Number((perCall * 100_000).toFixed(2)),
      selectedCallsCostUsd: Number((perCall * calls).toFixed(4)),
    };
  });

  return {
    chars,
    words,
    estimatedInputTokens,
    outputTokens,
    cacheHitPct,
    calls,
    pricingSyncedAt: PRICING_SYNCED_AT,
    pricingSource: PRICING_SOURCE,
    models: rows,
    disclaimer:
      'Token count uses a word/number/punctuation heuristic; pricing synced from BerriAI/litellm (verify vendor rate cards).',
  };
}
