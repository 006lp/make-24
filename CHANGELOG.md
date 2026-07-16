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
- A dedicated all-solutions C enumerator based on normalized expression trees, fixed-pool allocation, and associative/commutative deduplication.
- WASM APIs and a frontend solver mode for selecting four values and displaying every distinct solution.
- An exhaustive 1820-combination analyzer proving the 64-result capacity is sufficient; the observed maximum is 22 solutions.

### Fixed

- Load the Emscripten glue code as a public runtime script instead of importing it as a Vite source module.
- Prevent direct keyboard editing and model expression input as reusable card/operator tokens.
- Delete two-digit cards atomically and restore a card after its token is removed.
- Fix reverse-mode input being cleared immediately.
- Start every mode explicitly and delay the survival timer until the start action.
- Give classic, reverse, and survival modes independent random sequences.
- Show a stopwatch for the daily challenge and persist the first completion until the local date changes.
- Lock a solved reverse round immediately to prevent duplicate scoring and multiple queued puzzle changes.
- Replace reverse-mode DFS checks with sorted binary searches over the 1362-entry solution table.
- Disable hints in the daily challenge.
- Allow only one time penalty for a survival hint per puzzle and reset the streak whenever a hint is used.
- Update timer text in place instead of rebuilding the entire interface on every tick, preventing hover flicker and missed clicks.
- Apply survival time changes immediately, show the awarded seconds in the success message, and replace the puzzle with a prominent game-over panel when time expires.
