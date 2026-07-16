#include "game24.h"

#include <stdint.h>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define GAME24_EXPORT EMSCRIPTEN_KEEPALIVE
#else
#define GAME24_EXPORT
#endif

static Game24Puzzle current_puzzle;
static char solution_buffer[96];
static Game24SolutionSet all_solutions;

GAME24_EXPORT int game24_wasm_generate(uint32_t seed)
{
    return game24_generate_puzzle(&seed, &current_puzzle);
}

GAME24_EXPORT int game24_wasm_card(int position)
{
    if (position < 0 || position >= GAME24_CARD_COUNT) {
        return 0;
    }
    return current_puzzle.cards[position];
}

GAME24_EXPORT int game24_wasm_puzzle_index(void)
{
    return current_puzzle.table_index;
}

GAME24_EXPORT int game24_wasm_validate(int a, int b, int c, int d, const char *expression)
{
    int cards[GAME24_CARD_COUNT] = {a, b, c, d};
    return game24_validate_expression(cards, expression);
}

GAME24_EXPORT const char *game24_wasm_solution(int a, int b, int c, int d)
{
    int cards[GAME24_CARD_COUNT] = {a, b, c, d};
    solution_buffer[0] = '\0';
    game24_find_solution(cards, solution_buffer, sizeof(solution_buffer));
    return solution_buffer;
}

GAME24_EXPORT int game24_wasm_reverse_mask(int a, int b, int c)
{
    return game24_reverse_answer_mask(a, b, c);
}

GAME24_EXPORT int game24_wasm_solve_all(int a, int b, int c, int d)
{
    int cards[GAME24_CARD_COUNT] = {a, b, c, d};
    return game24_find_all_solutions(cards, &all_solutions);
}

GAME24_EXPORT const char *game24_wasm_solution_at(int index)
{
    if (index < 0 || index >= all_solutions.count) return "";
    return all_solutions.expressions[index];
}

GAME24_EXPORT int game24_wasm_solutions_truncated(void)
{
    return all_solutions.truncated;
}
