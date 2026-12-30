# Discord Monopoly

A Discord-native multiplayer property game with three modes:
- Board mode: a 40-space property-trading game.
- Classic card mode: fast property-set collection.
- Advanced card mode: configurable tactical card rules.

## Stack
- Node.js + TypeScript
- discord.js
- PostgreSQL + Prisma
- Zod, Pino, Vitest
- Docker and GitHub Actions

## Current milestone
Phase 1 foundation: bot bootstrap, slash-command registration, persistent lobby/session models, and premium Discord-native lobby UI.

## Requirements
- Node.js 20+
- PostgreSQL 15+
- Discord application with a bot token and applications.commands scope

## Setup
1. Copy `.env.example` to `.env` and fill in the Discord and database values.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run db:generate`
4. Apply schema: `npm run db:migrate`
5. Register slash commands: `npm run deploy:commands`
6. Start in development: `npm run dev`

Never commit `.env` or bot tokens.

## Commands
- `/monopoly create` — create a lobby and select a game mode.
- `/monopoly join` — join a lobby.
- `/monopoly leave` — leave a lobby.
- `/monopoly start` — host starts the match (engine integration follows in later phases).
- `/monopoly status` — inspect the current lobby or match.

## UI principles
The Discord interface uses compact embeds, restrained dark styling, property-colour accents, clear turn/status hierarchy, private ephemeral player information, and context-aware component controls. Discord components are used instead of an external web dashboard.

## Project status
The Phase 1 scaffold is not yet a complete playable game. Board rules, card rules, trading, auctions, and full match resolution are scheduled for subsequent milestones.
