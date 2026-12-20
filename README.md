# Marketforge

Desktop app for Path of Exile market intelligence: character upgrade planning, continuous deal hunting and price analytics.

## Current status

**Foundation stage (0.1.0).** The repository currently contains the desktop shell, module navigation and local credential storage. Trade search, item parsing, build simulation and AI planning are not implemented yet.

## Security: secrets never belong in Git

- Never commit `.env` files, API keys, POESESSID cookies, tokens, or account credentials.
- `.gitignore` excludes environment files and local build output.
- Desktop credentials are stored in the operating system user-data directory using Electron `safeStorage`; encrypted values are not written into the repository.
- POESESSID is sensitive session material. Do not paste it into issues, chat, logs, screenshots or AI prompts.
- AI provider keys will use the same local encrypted storage pattern. They must not be exposed to the renderer or sent to unrelated services.

## Stack

- Electron desktop shell with context isolation and sandbox enabled.
- React + TypeScript + Vite renderer.
- Local-only credential vault via Electron safeStorage.

## Development

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Desktop development:

```bash
npm run desktop:dev
```

Production build:

```bash
npm run desktop:build
```

## Planned architecture

- `core/items`: clipboard item parser and normalized item model.
- `core/builds`: saved characters and build profiles.
- `market/trade`: PoE1/PoE2 Trade adapters, query generation and response parsing.
- `market/scheduler`: adaptive rate-limit-aware search queue, backoff and deduplication.
- `market/scoring`: deterministic roll, price/value and upgrade scoring.
- `integrations/pob`: build simulation integration.
- `ai`: provider abstraction; AI plans search strategies, deterministic code performs continuous searches and scoring.

The scheduler must obey the limits and retry guidance actually returned by Trade. It must not attempt to bypass rate limits.

## Roadmap

1. Clipboard item parser and equipment slots.
2. PoE2 Trade query adapter and manual search test.
3. Rate-limit-aware scheduler and persistent result list.
4. Deterministic roll/value scoring and duplicate detection.
5. Build import/simulation and upgrade comparison.
6. AI strategy generation with optional providers.
7. PoE1 adapter and Market Hunter profiles.
