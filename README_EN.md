<div align="center">

# Make 24

A modern 24-point puzzle powered by C and WebAssembly

[简体中文](./README.md) · [Changelog](./CHANGELOG.md) · [License](./LICENSE.md)

![C](https://img.shields.io/badge/Core-C11-00599C?logo=c&logoColor=white)
![WebAssembly](https://img.shields.io/badge/Runtime-WebAssembly-654FF0?logo=webassembly&logoColor=white)
![TypeScript](https://img.shields.io/badge/Frontend-TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)
![pnpm](https://img.shields.io/badge/Package-pnpm-F69220?logo=pnpm&logoColor=white)
![License](https://img.shields.io/badge/License-AGPL--3.0-blue)

</div>

## Overview

Make 24 is a browser-based arithmetic puzzle. Solving, expression validation, puzzle generation, reverse lookup, and canonical solution deduplication are implemented in C and compiled to WebAssembly with Emscripten. TypeScript manages the interface, game modes, timers, local persistence, and engine adapters.

The project includes classic gameplay, a deterministic daily challenge, reverse puzzles, timed survival, and an all-solutions explorer. The C core uses exact rational arithmetic rather than floating-point approximations, while a fixed cross-platform PRNG keeps daily puzzles reproducible.

## Features

| Feature | Description |
| --- | --- |
| Classic | Draws from 1,362 known solvable combinations and asks the player to make 24 |
| Daily challenge | Uses a date-derived deterministic seed, a stopwatch, and one completion per local day |
| Reverse 24 | Shows three values and accepts every value from 1 to 13 that completes a solvable set |
| Timed survival | Starts at 60 seconds; correct answers add time, mistakes and hints subtract time |
| All solutions | Lets users select four values and enumerate every associative/commutative-normalized solution |
| Exact validation | Checks syntax, card multiplicity, division by zero, and an exact result of 24 |
| Structured input | Each card can be used once; two-digit cards are removed as one token |
| Development fallback | Uses a TypeScript engine when the WebAssembly runtime is unavailable |

## Technology

- C11 for the solver, exact arithmetic, parser, generator, and table lookup.
- WebAssembly for running the C core in browsers.
- Emscripten for generating WASM and its JavaScript runtime.
- TypeScript for the game state machine and browser integration.
- Vite for development and production builds.
- pnpm workspace for dependency and script management.

## Architecture

```text
┌──────────────────────────────────────────────────────────────┐
│                         Browser UI                           │
│ Modes · card controls · clocks · solution list · local data  │
└─────────────────────────────┬────────────────────────────────┘
                              │
                     GameSession state machine
                              │
                       GameEngine contract
                    ┌─────────┴─────────┐
                    │                   │
              WasmEngine          LocalEngine
                    │           development fallback
                    │
               Emscripten API
                    │
┌───────────────────┴──────────────────────────────────────────┐
│                           C Core                             │
│ Single DFS · all solutions · validation · PRNG · table query │
└──────────────────────────────────────────────────────────────┘
```

Dependencies flow in one direction. UI code depends on the session state, the session depends on the abstract engine, and only the WASM adapter knows how to call the C exports.

## Repository Layout

```text
24/
├─ core/
│  ├─ include/game24.h             # Public C API
│  ├─ generated/table24.h          # Generated 1,362-entry puzzle table
│  ├─ src/
│  │  ├─ solver.c                  # Fast single-solution DFS
│  │  ├─ all_solutions.c           # Enumeration and canonical deduplication
│  │  ├─ expression.c              # Parser and exact validator
│  │  ├─ generator.c               # PRNG, puzzle table, reverse lookup
│  │  └─ wasm_api.c                # WebAssembly export boundary
│  ├─ tests/test_game24.c          # Native regression tests
│  ├─ tools/analyze_all_solutions.c
│  ├─ tools/generate_table.c       # Reproducible table generator
│  └─ Makefile
├─ web/
│  ├─ src/app/                     # Templates and icons
│  ├─ src/game/                    # Types, random utilities, session state
│  ├─ src/infrastructure/          # WASM and TypeScript adapters
│  ├─ src/styles/                  # Responsive styling
│  └─ src/main.ts                  # Browser entrypoint
├─ scripts/
│  ├─ build-wasm.ps1
│  └─ test-core.ps1
├─ package.json
└─ pnpm-workspace.yaml
```

## Requirements

| Tool | Recommended version | Purpose |
| --- | --- | --- |
| Node.js | 20.19+ or 22.12+ | Vite and TypeScript |
| pnpm | 10+ | Workspace dependencies and scripts |
| GCC | C11 capable | Native core tests |
| Emscripten SDK | Latest stable | Compiling C to WebAssembly |

The frontend can run without Emscripten. In that case the badge shows `TS · DEV` and a curated TypeScript engine is used. Build WASM to access the complete 1,362-puzzle table and the canonical C all-solutions engine.

## Quick Start

```powershell
pnpm install
pnpm dev
```

Open:

```text
http://localhost:2424
```

## Build the WebAssembly Engine

Install and activate Emscripten:

```powershell
git clone https://github.com/emscripten-core/emsdk.git C:\devtools\emsdk
cd C:\devtools\emsdk
.\emsdk install latest
.\emsdk activate latest
& ".\emsdk_env.ps1"
```

Build the runtime:

```powershell
pnpm build:wasm
pnpm dev
```

Generated files:

```text
web/public/wasm/game24.js
web/public/wasm/game24.wasm
```

The application badge changes to `C · WASM` when the runtime loads successfully.

## Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm test:core` | Compile and run the native C tests |
| `pnpm test` | Run C tests and strict TypeScript checking |
| `pnpm build:wasm` | Compile the C core with Emscripten |
| `pnpm build:web` | Build only the frontend |
| `pnpm build` | Build both WebAssembly and the frontend |

## Game Modes

### Classic

Click Start, then build an expression by clicking cards and operators. Every card must be used exactly once, and the exact result must be 24. Used cards disappear and return when their token is deleted. The expression input is read-only, preventing values outside the current puzzle.

### Daily Challenge

- Encodes the local date as `YYYYMMDD` and mixes it with a fixed integer hash.
- Uses a deterministic xorshift32 random sequence.
- Starts a stopwatch only after the user clicks Start.
- Disables hints.
- Stores the first completion in `localStorage` and locks the challenge until the local date changes.

For a future global leaderboard, the trusted challenge date and puzzle identifier should be issued by a server.

### Reverse 24

Three values are displayed and the player selects a fourth value from 1 to 13. Every valid completion is accepted.

The C core does not run thirteen DFS searches. It sorts each candidate set and performs binary search over the 1,362-entry solvable table, returning all valid candidates as a 13-bit mask.

### Timed Survival

- Starts with 60 seconds.
- A correct answer adds 5 seconds.
- Every fifth consecutive correct answer adds 8 seconds.
- A wrong answer subtracts 5 seconds and breaks the streak.
- A hint can be used once per puzzle, subtracts 8 seconds, and breaks the streak.
- Remaining time is capped at 90 seconds.
- An explicit game-over panel replaces the puzzle when time reaches zero.

Timing is derived from `performance.now()` and a deadline. Clock ticks update only the visible text instead of recreating the entire interface.

### All Solutions

Choose four values from 1 to 13 and request all distinct solutions. The C enumerator explores all operator and grouping combinations, then normalizes expression trees:

- subtraction becomes signed addition;
- division becomes multiplication by a reciprocal;
- adjacent addition and multiplication nodes are flattened;
- canonical child signatures are sorted.

This removes duplicates caused by associativity and commutativity. It intentionally does not attempt full symbolic equivalence through distributivity or other algebraic transformations.

## Public C API

The public interface lives in [`core/include/game24.h`](./core/include/game24.h).

| Function | Purpose |
| --- | --- |
| `game24_has_solution` | Test whether four values are solvable |
| `game24_find_solution` | Return one valid expression |
| `game24_find_all_solutions` | Return every canonical distinct expression |
| `game24_validate_expression` | Validate syntax, cards, division, and result |
| `game24_generate_puzzle` | Generate a puzzle from deterministic state |
| `game24_reverse_answer_mask` | Return every valid reverse-mode completion |

The WebAssembly boundary exposes only simple numbers and strings. Game rules remain in the reusable C core.

## Algorithms and Data

### Exact Rational Arithmetic

Intermediate values are represented as reduced numerator/denominator pairs. A result is accepted when:

```c
numerator == 24 * denominator
```

No floating-point tolerance is involved.

### Puzzle Table

`core/generated/table24.h` contains every solvable unordered combination where `1≤a≤b≤c≤d≤13`: 1,362 entries out of 1,820 possible multisets.

The table is used for fast puzzle selection and reverse lookup. Free-form solving and all-solution enumeration still use the solver.

Regenerate the table with:

```powershell
gcc -std=c11 -O2 core/tools/generate_table.c -o core/build/generate_table.exe
.\core\build\generate_table.exe
```

### All-Solutions Capacity Audit

The analyzer exhaustively evaluates all 1,820 multisets:

```text
maximum=22 cards=1,1,11,13 truncated=0
```

The current capacity of 64 results is therefore sufficient for the implemented rules.

## Testing

```powershell
pnpm test
```

Coverage includes:

- known solvable and impossible puzzles;
- exact expression validation;
- wrong card usage, wrong values, and division by zero;
- deterministic daily generation;
- solvability of generated table puzzles;
- reverse answer masks;
- revalidation of every all-solutions result;
- the 22-solution regression case `1,1,11,13`;
- strict TypeScript checking.

## Production Build

```powershell
& "C:\devtools\emsdk\emsdk_env.ps1"
pnpm build
```

Frontend output is written to:

```text
web/dist/
```

The main branch provides a standard static build. Deno Deploy support and its text-only WebAssembly bundle are maintained on the `deploy/deno` branch.

## Troubleshooting

### The badge says `TS · DEV`

The WASM runtime is missing or failed to load. Run:

```powershell
pnpm build:wasm
```

Restart `pnpm dev` and force-refresh the browser with `Ctrl + F5`.

### C changes do not appear in the browser

Vite does not compile C files. Re-run `pnpm build:wasm` after every C change.

### Corepack or pnpm fails to start

```powershell
node --version
pnpm --version
corepack enable
corepack prepare pnpm@10.12.1 --activate
```

## Roadmap

- Generate reproducible difficulty metadata for all 1,362 puzzles.
- Add consistency tests between the WASM and TypeScript engines.
- Add browser end-to-end tests.
- Add daily history, streak tracking, and an optional leaderboard.
- Improve solution sorting, copying, and sharing.

## License

This project is licensed under the [GNU Affero General Public License v3.0](./LICENSE.md). If you modify and operate the project as a network service, review the corresponding-source obligations of AGPL-3.0.
