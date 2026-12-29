# llm-token-cost (TypeScript)

Zero-runtime-dependency TypeScript / Node 22+ CLI to estimate **LLM token counts**, context-window utilisation, and API call costs at 1K / 10K / 100K calls across frontier and mini models.

> **Browser version:** Try it offline in your browser at [rockautomaton / tools#tokens](https://yellow-water-08d0f590f.5.azurestaticapps.net/tools.html#tokens).

## Build & Run

```bash
npm install
npm run build

node dist/cli.js --text "You are an Azure operations triage agent..." --output-tokens 400
cat prompt.txt | node dist/cli.js --json
```

## Test

```bash
npm test
```

## License

Released under the [MIT License](LICENSE).
