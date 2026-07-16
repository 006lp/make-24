# Make 24

Make 24 is a browser puzzle game with a reusable C rules engine compiled to WebAssembly and a TypeScript/Vite frontend. The UI, game modes, engine adapter, and C solver are separated by stable interfaces.

## Features

- Classic, deterministic daily, reverse, and timed survival modes.
- An all-solutions tool where users select four values and enumerate every associative/commutative-normalized expression.
- Exact rational arithmetic in the C solver and expression validator.
- A fixed cross-platform PRNG instead of implementation-defined `rand()` sequences.
- Native C tests and TypeScript type checking.
- A TypeScript development engine when Emscripten is not installed yet.
- Structured button-only input with single-use cards and atomic deletion for two-digit values.
- A persistent once-per-day stopwatch challenge and table-backed reverse puzzle lookup.

## Quick start

```powershell
cd 24
pnpm install
pnpm dev
```

Open `http://localhost:2424`. The `TS · DEV` badge means the development engine is active.

## Build the C engine as WebAssembly

Install and activate Emscripten, then run:

```powershell
pnpm build:wasm
pnpm dev
```

The generated files are placed in `web/public/wasm`. Once loaded, the application badge changes to `C · WASM`.

## Commands

```powershell
pnpm dev
pnpm test:core
pnpm test
pnpm build:wasm
pnpm build:web
pnpm build
```

## Architecture

```text
UI -> GameSession -> GameEngine -> WasmEngine -> C/WASM
                              \-> LocalEngine (development fallback)
```

The public C API lives in `core/include/game24.h`. Game modes depend only on the frontend `GameEngine` abstraction, so adding a mode does not require changing the DFS solver.
