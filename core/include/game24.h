#ifndef GAME24_H
#define GAME24_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define GAME24_CARD_COUNT 4
#define GAME24_MIN_CARD 1
#define GAME24_MAX_CARD 13
#define GAME24_MAX_SOLUTIONS 64
#define GAME24_SOLUTION_LENGTH 96

typedef struct {
    int cards[GAME24_CARD_COUNT];
    int table_index;
} Game24Puzzle;

typedef enum {
    GAME24_VALID = 1,
    GAME24_INVALID_EXPRESSION = 0,
    GAME24_WRONG_VALUE = -1,
    GAME24_WRONG_CARDS = -2,
    GAME24_DIVISION_BY_ZERO = -3
} Game24Validation;

typedef struct {
    int count;
    int truncated;
    char expressions[GAME24_MAX_SOLUTIONS][GAME24_SOLUTION_LENGTH];
} Game24SolutionSet;

int game24_has_solution(const int cards[GAME24_CARD_COUNT]);
int game24_find_solution(const int cards[GAME24_CARD_COUNT], char *output, size_t output_size);
int game24_find_all_solutions(const int cards[GAME24_CARD_COUNT], Game24SolutionSet *output);
Game24Validation game24_validate_expression(const int cards[GAME24_CARD_COUNT], const char *expression);

uint32_t game24_seed_from_date(int year, int month, int day);
uint32_t game24_random_next(uint32_t *state);
int game24_puzzle_count(void);
int game24_get_puzzle(int index, Game24Puzzle *output);
int game24_generate_puzzle(uint32_t *state, Game24Puzzle *output);
uint16_t game24_reverse_answer_mask(int a, int b, int c);
int game24_reverse_answer_count(uint16_t mask);

#ifdef __cplusplus
}
#endif

#endif
