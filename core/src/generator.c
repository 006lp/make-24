#include "game24.h"
#include "../../legacy/table24.h"

static uint32_t mix_seed(uint32_t value)
{
    value ^= value >> 16;
    value *= 0x7feb352dU;
    value ^= value >> 15;
    value *= 0x846ca68bU;
    value ^= value >> 16;
    return value == 0 ? 1U : value;
}

uint32_t game24_seed_from_date(int year, int month, int day)
{
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
        return 1U;
    }
    return mix_seed((uint32_t)year * 10000U + (uint32_t)month * 100U + (uint32_t)day);
}

uint32_t game24_random_next(uint32_t *state)
{
    uint32_t value;
    if (state == 0) {
        return 0;
    }
    value = *state == 0 ? 1U : *state;
    value ^= value << 13;
    value ^= value >> 17;
    value ^= value << 5;
    *state = value;
    return value;
}

int game24_puzzle_count(void)
{
    return SOLVABLE_COMBOS_COUNT;
}

int game24_get_puzzle(int index, Game24Puzzle *output)
{
    Combo24 combo;
    if (output == 0 || index < 0 || index >= SOLVABLE_COMBOS_COUNT) {
        return 0;
    }
    combo = SOLVABLE_COMBOS[index];
    output->cards[0] = combo.a;
    output->cards[1] = combo.b;
    output->cards[2] = combo.c;
    output->cards[3] = combo.d;
    output->table_index = index;
    return 1;
}

int game24_generate_puzzle(uint32_t *state, Game24Puzzle *output)
{
    int index;
    int i;
    if (state == 0 || output == 0) {
        return 0;
    }
    index = (int)(game24_random_next(state) % (uint32_t)SOLVABLE_COMBOS_COUNT);
    if (!game24_get_puzzle(index, output)) {
        return 0;
    }
    for (i = GAME24_CARD_COUNT - 1; i > 0; --i) {
        int j = (int)(game24_random_next(state) % (uint32_t)(i + 1));
        int temporary = output->cards[i];
        output->cards[i] = output->cards[j];
        output->cards[j] = temporary;
    }
    return 1;
}

static void sort_cards(int cards[GAME24_CARD_COUNT])
{
    int i;
    for (i = 1; i < GAME24_CARD_COUNT; ++i) {
        int value = cards[i];
        int position = i;
        while (position > 0 && cards[position - 1] > value) {
            cards[position] = cards[position - 1];
            --position;
        }
        cards[position] = value;
    }
}

static int compare_combo(const int cards[GAME24_CARD_COUNT], Combo24 combo)
{
    const int values[GAME24_CARD_COUNT] = {combo.a, combo.b, combo.c, combo.d};
    int i;
    for (i = 0; i < GAME24_CARD_COUNT; ++i) {
        if (cards[i] < values[i]) return -1;
        if (cards[i] > values[i]) return 1;
    }
    return 0;
}

static int table_has_solution(int a, int b, int c, int d)
{
    int cards[GAME24_CARD_COUNT] = {a, b, c, d};
    int low = 0;
    int high = SOLVABLE_COMBOS_COUNT - 1;
    sort_cards(cards);
    while (low <= high) {
        int middle = low + (high - low) / 2;
        int comparison = compare_combo(cards, SOLVABLE_COMBOS[middle]);
        if (comparison == 0) return 1;
        if (comparison < 0) high = middle - 1;
        else low = middle + 1;
    }
    return 0;
}

uint16_t game24_reverse_answer_mask(int a, int b, int c)
{
    uint16_t mask = 0;
    int candidate;
    if (a < GAME24_MIN_CARD || a > GAME24_MAX_CARD ||
        b < GAME24_MIN_CARD || b > GAME24_MAX_CARD ||
        c < GAME24_MIN_CARD || c > GAME24_MAX_CARD) {
        return 0;
    }
    for (candidate = GAME24_MIN_CARD; candidate <= GAME24_MAX_CARD; ++candidate) {
        if (table_has_solution(a, b, c, candidate)) {
            mask |= (uint16_t)(1U << (candidate - 1));
        }
    }
    return mask;
}

int game24_reverse_answer_count(uint16_t mask)
{
    int count = 0;
    while (mask != 0) {
        count += mask & 1U;
        mask >>= 1;
    }
    return count;
}
