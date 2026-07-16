$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$core = Join-Path $root 'core'
$build = Join-Path $core 'build'
$binary = Join-Path $build 'test_game24.exe'

New-Item -ItemType Directory -Force -Path $build | Out-Null
Push-Location $core
try {
    & gcc -std=c11 -O2 -Wall -Wextra -Wpedantic -Iinclude `
        src/solver.c src/all_solutions.c src/expression.c src/generator.c tests/test_game24.c `
        -o $binary
    if ($LASTEXITCODE -ne 0) { throw 'C core compilation failed.' }
    & $binary
    if ($LASTEXITCODE -ne 0) { throw 'C core tests failed.' }
}
finally {
    Pop-Location
}
