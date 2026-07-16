$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root 'web/public/wasm/game24.js'
$emcc = Get-Command emcc -ErrorAction SilentlyContinue

if (-not $emcc) {
    Write-Warning 'emcc was not found. Skipping WASM compilation; the web app will use its TypeScript development engine.'
    Write-Host 'Install Emscripten, activate emsdk_env.ps1, then run: pnpm build:wasm'
    exit 0
}

Push-Location $root
try {
    & emcc `
        core/src/solver.c `
        core/src/all_solutions.c `
        core/src/expression.c `
        core/src/generator.c `
        core/src/wasm_api.c `
        -Icore/include `
        -O3 `
        -sMODULARIZE=1 `
        -sEXPORT_NAME=createGame24Module `
        -sENVIRONMENT=web `
        -sALLOW_MEMORY_GROWTH=1 `
        '-sEXPORTED_FUNCTIONS=["_game24_wasm_generate","_game24_wasm_card","_game24_wasm_puzzle_index","_game24_wasm_validate","_game24_wasm_solution","_game24_wasm_reverse_mask","_game24_wasm_solve_all","_game24_wasm_solution_at","_game24_wasm_solutions_truncated"]' `
        '-sEXPORTED_RUNTIME_METHODS=["ccall"]' `
        -o $output
    if ($LASTEXITCODE -ne 0) { throw 'WASM compilation failed.' }
    Write-Host "WASM generated at $output"
}
finally {
    Pop-Location
}
