#include "game24.h"

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int64_t numerator;
    int64_t denominator;
} Rational;

typedef struct {
    Rational value;
    char expression[96];
} Candidate;

static int64_t gcd64(int64_t a, int64_t b)
{
    a = llabs(a);
    b = llabs(b);
    while (b != 0) {
        int64_t remainder = a % b;
        a = b;
        b = remainder;
    }
    return a == 0 ? 1 : a;
}

static Rational rational_make(int64_t numerator, int64_t denominator)
{
    int64_t divisor;
    if (denominator < 0) {
        numerator = -numerator;
        denominator = -denominator;
    }
    divisor = gcd64(numerator, denominator);
    return (Rational){numerator / divisor, denominator / divisor};
}

static int rational_equal(Rational left, Rational right)
{
    return left.numerator == right.numerator && left.denominator == right.denominator;
}

static int search(Candidate *items, int count, char *output, size_t output_size)
{
    int i;
    int j;
    if (count == 1) {
        if (!rational_equal(items[0].value, (Rational){24, 1})) {
            return 0;
        }
        if (output != NULL && output_size > 0) {
            snprintf(output, output_size, "%s", items[0].expression);
        }
        return 1;
    }

    for (i = 0; i < count; ++i) {
        for (j = i + 1; j < count; ++j) {
            Candidate next[GAME24_CARD_COUNT];
            Candidate results[6];
            int next_count = 0;
            int result_count = 0;
            int k;
            Rational a = items[i].value;
            Rational b = items[j].value;

            for (k = 0; k < count; ++k) {
                if (k != i && k != j) {
                    next[next_count++] = items[k];
                }
            }

#define ADD_RESULT(NUM, DEN, FORMAT, LEFT, RIGHT) do { \
    results[result_count].value = rational_make((NUM), (DEN)); \
    snprintf(results[result_count].expression, sizeof(results[result_count].expression), \
             FORMAT, (LEFT), (RIGHT)); \
    ++result_count; \
} while (0)

            ADD_RESULT(a.numerator * b.denominator + b.numerator * a.denominator,
                       a.denominator * b.denominator, "(%s+%s)", items[i].expression, items[j].expression);
            ADD_RESULT(a.numerator * b.numerator, a.denominator * b.denominator,
                       "(%s*%s)", items[i].expression, items[j].expression);
            ADD_RESULT(a.numerator * b.denominator - b.numerator * a.denominator,
                       a.denominator * b.denominator, "(%s-%s)", items[i].expression, items[j].expression);
            ADD_RESULT(b.numerator * a.denominator - a.numerator * b.denominator,
                       a.denominator * b.denominator, "(%s-%s)", items[j].expression, items[i].expression);
            if (b.numerator != 0) {
                ADD_RESULT(a.numerator * b.denominator, a.denominator * b.numerator,
                           "(%s/%s)", items[i].expression, items[j].expression);
            }
            if (a.numerator != 0) {
                ADD_RESULT(b.numerator * a.denominator, b.denominator * a.numerator,
                           "(%s/%s)", items[j].expression, items[i].expression);
            }
#undef ADD_RESULT

            for (k = 0; k < result_count; ++k) {
                next[next_count] = results[k];
                if (search(next, next_count + 1, output, output_size)) {
                    return 1;
                }
            }
        }
    }
    return 0;
}

int game24_find_solution(const int cards[GAME24_CARD_COUNT], char *output, size_t output_size)
{
    Candidate items[GAME24_CARD_COUNT];
    int i;
    if (cards == NULL) {
        return 0;
    }
    for (i = 0; i < GAME24_CARD_COUNT; ++i) {
        if (cards[i] < GAME24_MIN_CARD || cards[i] > GAME24_MAX_CARD) {
            return 0;
        }
        items[i].value = (Rational){cards[i], 1};
        snprintf(items[i].expression, sizeof(items[i].expression), "%d", cards[i]);
    }
    if (output != NULL && output_size > 0) {
        output[0] = '\0';
    }
    return search(items, GAME24_CARD_COUNT, output, output_size);
}

int game24_has_solution(const int cards[GAME24_CARD_COUNT])
{
    return game24_find_solution(cards, NULL, 0);
}
