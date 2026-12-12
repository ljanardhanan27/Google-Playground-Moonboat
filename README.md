# 🌙⛵ Moonboat

> *"Fold a tiny paper boat, catch a little starlight, and drift through four dreamy moonlit chapters."*

A sweet, quiet little river adventure built for [Google Playground](https://playground.google/game/6437967471468131237?ref=your_games) by **MochiPuffPuff**. Steer a delicate paper boat down a winding moonlit stream, scoop up glowing crescent fragments, and enjoy a gentle night-time trip across four dreamy stretches of water.

## ✨ Tiny Things You'll Find On Board

- **Four Dreamy River Stretches (`journeyProgression.ts`, `riverWorld.ts`):** Drift through four atmospheric stages while gathering shiny crescent fragments along the bends.
- **Soft River Glow & Motion (`riverRenderer.ts`, `design/`):** Custom river visuals, dreamy lighting, and cozy palette tokens that keep things easy on the eyes.
- **Sleepy Night Audio (`moonboatAudio.ts`):** Gentle river sounds and soft cues for late-night play.
- **Boat Shop (`BoatShopModal.tsx`):** Peek into the shop for cute boat picks and little journey upgrades.
- **Moon Journal (`MoonJournalModals.tsx`):** Flip through your journal entries and keep track of your collected crescents.
- **Comfy Controls Everywhere (`TouchControls.tsx`, `tv.tsx`, `SettingsModal.tsx`, `accessibility.ts`):** Play with touch controls, big-screen/TV support, cozy settings, and accessibility helpers.

## 🗺️ Shelf & File Map

```text
├── assets/               # Sprites, sounds, and cozy visual/audio bits
├── design/               # Color tokens and visual styling
├── utils/                # Helper spells and utilities
├── App.tsx               # Main game loop and state flow
├── BoatShopModal.tsx     # Boat customization & shop modal
├── MoonJournalModals.tsx # Moon & crescent journal modals
├── SettingsModal.tsx     # Audio, display, and game settings
├── TouchControls.tsx     # Mobile / touch controls
├── accessibility.ts      # Accessibility helpers
├── constants.ts          # Tunable river and boat constants
├── journeyProgression.ts # Four-stage river & journey progression
├── moonboatAudio.ts      # Sound effects & ambient river audio
├── riverRenderer.ts      # Canvas & river rendering
├── riverWorld.ts         # River simulation & crescent fragments
└── tv.tsx                # TV / large-display support
