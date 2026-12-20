# Marketforge

Desktop app for Path of Exile market intelligence: character upgrade planning, market search preparation, continuous deal hunting and price analytics.

## Current status

**Trade search integration in progress (0.3.1-dev).** The desktop shell stores POESESSID locally with Electron safeStorage. Upgrade Finder now has a manual Trade search action and renders returned listings, prices, sellers and skipped mods. Search results are not fabricated; an unsuccessful request is shown as an error.

The adapter uses the PoE1 and PoE2 website Trade endpoints, caches public catalog data, fetches up to ten listings per search and observes rate-limit response headers. The website endpoints are not a stable public developer API and may change. POESESSID is a session cookie, not an account ID or OAuth client ID. Real end-to-end behavior still requires testing with the user's own session and current leagues.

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
- Next: test live queries on both games, expand listing pagination and game-specific filter coverage, then add deterministic candidate scoring and AI strategy providers.

The planner currently uses transparent local heuristics and does not invent Trade stat IDs. Before any live integration, query fields and mod IDs must be validated against current game-specific Trade data. The scheduler must obey rate limits and server retry guidance; it must not attempt to bypass them.
