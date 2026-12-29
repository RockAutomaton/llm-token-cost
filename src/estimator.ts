export interface ModelPricing {
  id: string;
  label: string;
  provider: string;
  contextWindow: number;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
}

export interface ModelCostRow {
  model: string;
  provider: string;
  contextWindow: number;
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
  calls: number;
  models: ModelCostRow[];
  disclaimer: string;
}

/** Indicative list-price reference table (USD per 1M tokens). Verify vendor pricing before budgeting. */
export const DEFAULT_MODELS: readonly ModelPricing[] = [
  {
    id: 'claude-sonnet',
    label: 'Claude Sonnet (Frontier)',
    provider: 'Anthropic',
    contextWindow: 200_000,
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
  },
  {
    id: 'gpt-flagship',
    label: 'GPT Flagship',
    provider: 'OpenAI',
    contextWindow: 128_000,
    inputPerMillionUsd: 2.5,
    outputPerMillionUsd: 10.0,
  },
  {
    id: 'gpt-mini',
    label: 'GPT Mini',
    provider: 'OpenAI',
    contextWindow: 128_000,
    inputPerMillionUsd: 0.15,
    outputPerMillionUsd: 0.6,
  },
  {
    id: 'gemini-pro',
    label: 'Gemini Pro',
    provider: 'Google',
    contextWindow: 1_000_000,
    inputPerMillionUsd: 1.25,
    outputPerMillionUsd: 10.0,
  },
  {
    id: 'gemini-flash',
    label: 'Gemini Flash',
    provider: 'Google',
    contextWindow: 1_000_000,
    inputPerMillionUsd: 0.1,
    outputPerMillionUsd: 0.4,
  },
];

export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  // Deterministic heuristic (~4 chars/token) matching fastmcp/dotnet starters
  return Math.max(1, Math.ceil(text.length / 4));
}

export function estimateCostReport(
  text: string,
  options: { outputTokens?: number; calls?: number; models?: readonly ModelPricing[] } = {}
): TokenCostReport {
  const outputTokens = Math.max(0, Math.floor(options.outputTokens ?? 300));
  const calls = Math.max(1, Math.floor(options.calls ?? 10_000));
  const models = options.models ?? DEFAULT_MODELS;

  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedInputTokens = estimateTokens(text);

  const rows: ModelCostRow[] = models.map((m) => {
    const perCall =
      (estimatedInputTokens / 1_000_000) * m.inputPerMillionUsd +
      (outputTokens / 1_000_000) * m.outputPerMillionUsd;
    const contextPct = Number(((estimatedInputTokens / m.contextWindow) * 100).toFixed(3));
    return {
      model: m.label,
      provider: m.provider,
      contextWindow: m.contextWindow,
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
    calls,
    models: rows,
    disclaimer: 'Token count is an estimate (~4 chars/token); pricing is indicative USD per 1M tokens.',
  };
}
