# Changelog

All notable changes to this project are documented in this file.

## [0.1.0] - 2026-07-16

### Added

- Decoupled C core with solver, exact expression validation, deterministic generator, reverse-mode answer mask, and WASM exports.
- Native C test suite covering solvable and impossible puzzles, validation, deterministic generation, and reverse answers.
- pnpm workspace with a Vite and strict TypeScript frontend.
- Classic, daily challenge, reverse 24, and timed survival game sessions.
- Responsive accessible UI with keyboard focus states and reduced-motion support.
- Emscripten build script and a TypeScript development fallback.
- Chinese and English project documentation.

### Fixed

- Load the Emscripten glue code as a public runtime script instead of importing it as a Vite source module.
