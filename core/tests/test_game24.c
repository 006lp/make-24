#include "game24.h"

#include <assert.h>
#include <stdio.h>
#include <string.h>

static void test_solver(void)
{
    int solvable[4] = {1, 3, 4, 6};
    int impossible[4] = {1, 1, 1, 1};
    char solution[96];
    assert(game24_has_solution(solvable));
    assert(!game24_has_solution(impossible));
    assert(game24_find_solution(solvable, solution, sizeof(solution)));
    assert(strlen(solution) > 0);
}

static void test_validation(void)
{
    int cards[4] = {1, 3, 4, 6};
    assert(game24_validate_expression(cards, "6/(1-3/4)") == GAME24_VALID);
    assert(game24_validate_expression(cards, "6*4") == GAME24_WRONG_CARDS);
    assert(game24_validate_expression(cards, "1+3+4+6") == GAME24_WRONG_VALUE);
    assert(game24_validate_expression(cards, "6/(3-3)") == GAME24_DIVISION_BY_ZERO);
}

static void test_generator(void)
{
    uint32_t left_seed = game24_seed_from_date(2026, 7, 16);
    uint32_t right_seed = game24_seed_from_date(2026, 7, 16);
    Game24Puzzle left;
    Game24Puzzle right;
    assert(game24_generate_puzzle(&left_seed, &left));
    assert(game24_generate_puzzle(&right_seed, &right));
    assert(left.table_index == right.table_index);
    assert(memcmp(left.cards, right.cards, sizeof(left.cards)) == 0);
    assert(game24_has_solution(left.cards));

    {
        const int curated[][4] = {
            {1,3,4,6}, {1,5,5,5}, {2,2,6,6}, {2,3,4,12}, {2,5,7,10},
            {3,3,7,7}, {3,4,6,8}, {4,4,7,7}, {4,6,8,12}, {5,5,5,9},
            {5,6,7,8}, {6,6,6,6}, {6,8,9,11}, {7,8,8,10}, {8,8,10,12}
        };
        size_t index;
        for (index = 0; index < sizeof(curated) / sizeof(curated[0]); ++index) {
            assert(game24_has_solution(curated[index]));
        }
    }
}

static void test_reverse(void)
{
    uint16_t mask = game24_reverse_answer_mask(1, 3, 4);
    assert(mask != 0);
    assert((mask & (1U << (6 - 1))) != 0);
    assert(game24_reverse_answer_count(mask) > 0);
}

static void test_all_solutions(void)
{
    int cards[4] = {1, 3, 4, 6};
    int maximum_cards[4] = {1, 1, 11, 13};
    Game24SolutionSet solutions;
    int index;
    assert(game24_find_all_solutions(cards, &solutions) > 0);
    assert(!solutions.truncated);
    for (index = 0; index < solutions.count; ++index) {
        assert(game24_validate_expression(cards, solutions.expressions[index]) == GAME24_VALID);
    }
    assert(game24_find_all_solutions(maximum_cards, &solutions) == 22);
    assert(!solutions.truncated);
}

int main(void)
{
    test_solver();
    test_validation();
    test_generator();
    test_reverse();
    test_all_solutions();
    puts("game24 core tests passed");
    return 0;
}
