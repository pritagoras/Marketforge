# Marketforge

Desktop app for Path of Exile market intelligence: character upgrade planning, market search preparation, continuous deal hunting and price analytics.

## Current status

**Foundation / character workspace stage (0.2.0).** Electron desktop shell, secure local credential storage, PoE item clipboard parser, persistent character profile and equipment slots, and a local Trade-search blueprint generator are implemented. The blueprint is an internal planning format only: it does not submit Trade requests or claim to be an official Trade query.

## Security: secrets never belong in Git

- Never commit `.env` files, API keys, POESESSID cookies, tokens, or account credentials.
- `.gitignore` excludes environment files and local build output.
- Desktop credentials are stored in the operating system user-data directory using Electron `safeStorage`.
- Character profile and imported equipment are stored in the local application browser storage on this device.
- POESESSID is sensitive session material. Do not paste it into issues, chat, logs, screenshots or AI prompts.
- AI provider keys must use the local encrypted storage pattern. They must not be exposed to the renderer or sent to unrelated services.

## Stack

- Electron desktop shell with context isolation and sandbox enabled.
- React + TypeScript + Vite renderer.
- Local-only credential vault via Electron safeStorage.
- Local character/equipment model and deterministic Trade-search blueprint.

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
- `src/core/tradeSearchPlan.ts`: deterministic internal search blueprint.
- Next: official Trade adapter and mod-ID normalization, adaptive rate-limit-aware scheduler, result parser, roll/value scoring, Path of Building integration, AI strategy providers.

The scheduler must obey the limits and retry guidance actually returned by Trade. It must not attempt to bypass rate limits. Search plans remain local until an official adapter is implemented and tested.
