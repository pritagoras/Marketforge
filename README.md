# Marketforge

Desktop app for Path of Exile market intelligence: character upgrade planning, market search preparation, continuous deal hunting and price analytics.

## Current status

**Upgrade search studio preview (0.3.0).** Electron desktop shell, secure local credential storage, PoE item clipboard parser, persistent character profile/equipment and a detailed Upgrade Finder search-plan preview are implemented.

The Upgrade Finder currently shows the target slot/base, online status, budget cap, recognized item stats, heuristic roll thresholds, and a staged search strategy (strict, balanced or budget-oriented). Filters are visibly classified as required, preferred or optional, with an explanation and source for each one. This is a local preview only: it does not send Trade requests, return live listings, or claim to use official mod IDs.

## Security: secrets never belong in Git

- Never commit `.env` files, API keys, POESESSID cookies, tokens, or account credentials.
- `.gitignore` excludes environment files and local build output.
- Desktop credentials are stored in the operating system user-data directory using Electron `safeStorage`.
- Character profile and imported equipment are stored in local application storage on this device.
- POESESSID is sensitive session material. Do not paste it into issues, chat, logs, screenshots or AI prompts.
- AI provider keys must use the local encrypted storage pattern. They must not be exposed to the renderer or sent to unrelated services.

## Stack

- Electron desktop shell with context isolation and sandbox enabled.
- React + TypeScript + Vite renderer.
- Local-only credential vault via Electron safeStorage.
- Local character/equipment model and deterministic search-plan preview.

## Development

Requires Node.js 20+.

```bash
npm install
npm run dev
npm run desktop:dev
npm run desktop:build
```

## Planned architecture

- `src/lib/poeItemParser.ts`: clipboard item parser.
- `src/core/character.ts`: saved character profile and equipment slots.
- `src/core/tradeSearchPlan.ts`: local filter planner, staged thresholds and filter explanations.
- Next: validate game-specific Trade query schemas and stat IDs, implement a rate-limit-aware adapter, parse listings, compare candidate rolls and prices, then add AI strategy providers.

The planner currently uses transparent local heuristics and does not invent Trade stat IDs. Before any live integration, query fields and mod IDs must be validated against current game-specific Trade data. The scheduler must obey rate limits and server retry guidance; it must not attempt to bypass them.
