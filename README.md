# Moonboat

Guide a delicate paper boat down a winding moonlit river while collecting glowing crescent fragments across a dreamy, atmospheric journey.

## Overview

**Moonboat** is a single-player river-journey experience built with TypeScript and React/TSX components, pairing custom river rendering, procedural/interactive audio, touch and TV/display support, a boat shop, and a moon journal.

## Project Structure

```text
├── assets/               # Visual, audio, and media assets
├── design/               # Design tokens, styling, and visual system files
├── utils/                # Shared helper utilities
├── App.tsx               # Main application entry and state orchestration
├── BoatShopModal.tsx     # Modal for browsing/customizing boats or upgrades
├── MoonJournalModals.tsx # Modal views for journal entries and moon/crescent progress
├── SettingsModal.tsx     # Game and audio/display configuration modal
├── TouchControls.tsx     # On-screen touch controls for mobile/touch play
├── accessibility.ts      # Accessibility helpers and settings support
├── agent_injected.d.ts   # Type declarations for injected runtime/agent globals
├── constants.ts          # Shared game constants and configuration values
├── index.tsx             # React DOM mount point
├── journeyProgression.ts # Progression logic across stages/segments of the river
├── moonboatAudio.ts      # Sound effects and ambient audio handling
├── playground_config.json# Playground experiment/runtime configuration
├── riverRenderer.ts      # Canvas/rendering logic for the river and visual effects
├── riverWorld.ts         # River world simulation, entities, and crescent fragments
├── tsconfig.json         # TypeScript compiler configuration
├── tv.tsx                # Large-screen / TV layout or control support
├── utils.ts              # General utility functions
└── THIRD_PARTY_NOTICES.md# Third-party attribution and license notices
