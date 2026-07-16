#include "game24.h"

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CANONICAL_LENGTH 192
#define TERM_POOL_CAPACITY 32

typedef struct Term Term;

typedef struct {
    Term *term;
    int sign;
} TermItem;

struct Term {
    char operation;
    int value;
    int count;
    TermItem items[GAME24_CARD_COUNT];
};

typedef struct {
    char expression[GAME24_SOLUTION_LENGTH];
    Term *term;
} Formula;

typedef struct {
    char operation;
    int right_sign;
    int commutative;
} Operation;

typedef struct {
    Term pool[TERM_POOL_CAPACITY];
    int pool_count;
    char signatures[GAME24_MAX_SOLUTIONS][CANONICAL_LENGTH];
    int signature_count;
    Game24SolutionSet *solutions;
} Enumerator;

typedef struct {
    int64_t numerator;
    int64_t denominator;
} Rational;

static const Operation OPERATIONS[] = {
    {'+', 1, 1},
    {'+', -1, 0},
    {'*', 1, 1},
    {'*', -1, 0},
};

static Enumerator enumerator;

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

static Rational reduce(int64_t numerator, int64_t denominator)
{
    int64_t divisor;
    if (denominator < 0) {
        numerator = -numerator;
        denominator = -denominator;
    }
    divisor = gcd64(numerator, denominator);
    return (Rational){numerator / divisor, denominator / divisor};
}

static Term *allocate_term(void)
{
    if (enumerator.pool_count >= TERM_POOL_CAPACITY) return NULL;
    return &enumerator.pool[enumerator.pool_count++];
}

static Term *make_leaf(int value)
{
    Term *term = allocate_term();
    if (term == NULL) return NULL;
    *term = (Term){.operation = 'N', .value = value};
    return term;
}

static int flatten(Term *term, char operation, int sign, TermItem *output, int count)
{
    int index;
    if (term->operation != operation) {
        output[count++] = (TermItem){term, sign};
        return count;
    }
    for (index = 0; index < term->count; ++index) {
        count = flatten(term->items[index].term, operation,
                        sign * term->items[index].sign, output, count);
    }
    return count;
}

static Term *join(char operation, Term *left, Term *right, int right_sign)
{
    TermItem items[2 * GAME24_CARD_COUNT];
    Term *result;
    int count = flatten(left, operation, 1, items, 0);
    count = flatten(right, operation, right_sign, items, count);
    result = allocate_term();
    if (result == NULL || count > GAME24_CARD_COUNT) return NULL;
    result->operation = operation;
    result->count = count;
    memcpy(result->items, items, (size_t)count * sizeof(items[0]));
    return result;
}

static int evaluate(Term *term, Rational *output)
{
    Rational accumulator;
    int index;
    if (term->operation == 'N') {
        *output = (Rational){term->value, 1};
        return 1;
    }
    accumulator = term->operation == '+' ? (Rational){0, 1} : (Rational){1, 1};
    for (index = 0; index < term->count; ++index) {
        Rational value;
        if (!evaluate(term->items[index].term, &value)) return 0;
        if (term->operation == '+') {
            accumulator = reduce(accumulator.numerator * value.denominator +
                                 term->items[index].sign * value.numerator * accumulator.denominator,
                                 accumulator.denominator * value.denominator);
        } else if (term->items[index].sign > 0) {
            accumulator = reduce(accumulator.numerator * value.numerator,
                                 accumulator.denominator * value.denominator);
        } else {
            if (value.numerator == 0) return 0;
            accumulator = reduce(accumulator.numerator * value.denominator,
                                 accumulator.denominator * value.numerator);
        }
    }
    *output = accumulator;
    return 1;
}

static char operation_character(char operation, int sign)
{
    return operation == '+' ? (sign > 0 ? '+' : '-') : (sign > 0 ? '*' : '/');
}

static int compare_strings(const void *left, const void *right)
{
    return strcmp((const char *)left, (const char *)right);
}

static void canonicalize(Term *term, char *output, size_t output_size)
{
    char parts[GAME24_CARD_COUNT][CANONICAL_LENGTH];
    int index;
    int position;
    if (term->operation == 'N') {
        snprintf(output, output_size, "%d", term->value);
        return;
    }
    for (index = 0; index < term->count; ++index) {
        char child[CANONICAL_LENGTH - 12];
        canonicalize(term->items[index].term, child, sizeof(child));
        snprintf(parts[index], sizeof(parts[index]), "%c%s",
                 operation_character(term->operation, term->items[index].sign), child);
    }
    qsort(parts, (size_t)term->count, sizeof(parts[0]), compare_strings);
    position = snprintf(output, output_size, "%c(", term->operation);
    for (index = 0; index < term->count && position > -1 && (size_t)position < output_size; ++index) {
        position += snprintf(output + position, output_size - (size_t)position, "%s", parts[index]);
    }
    if (position > -1 && (size_t)position < output_size) {
        snprintf(output + position, output_size - (size_t)position, ")");
    }
}

static int signature_exists(const char *signature)
{
    int index;
    for (index = 0; index < enumerator.signature_count; ++index) {
        if (strcmp(enumerator.signatures[index], signature) == 0) return 1;
    }
    return 0;
}

static void emit_solution(const Formula *formula)
{
    Rational value;
    char signature[CANONICAL_LENGTH];
    int index;
    if (!evaluate(formula->term, &value) || value.numerator != 24 * value.denominator) return;
    canonicalize(formula->term, signature, sizeof(signature));
    if (signature_exists(signature)) return;
    if (enumerator.signature_count >= GAME24_MAX_SOLUTIONS) {
        enumerator.solutions->truncated = 1;
        return;
    }
    index = enumerator.signature_count++;
    snprintf(enumerator.signatures[index], sizeof(enumerator.signatures[index]), "%s", signature);
    snprintf(enumerator.solutions->expressions[index], GAME24_SOLUTION_LENGTH,
             "%s", formula->expression);
    enumerator.solutions->count = enumerator.signature_count;
}

static Formula combine(Formula left, Formula right, const Operation *operation)
{
    Formula result = {{0}, NULL};
    snprintf(result.expression, sizeof(result.expression), "(%.*s%c%.*s)",
             GAME24_SOLUTION_LENGTH / 2 - 3, left.expression,
             operation_character(operation->operation, operation->right_sign),
             GAME24_SOLUTION_LENGTH / 2 - 3, right.expression);
    result.term = join(operation->operation, left.term, right.term, operation->right_sign);
    return result;
}

static void enumerate(Formula *formulas, int count)
{
    int left;
    int right;
    if (count == 1) {
        emit_solution(&formulas[0]);
        return;
    }
    for (left = 0; left < count; ++left) {
        for (right = left + 1; right < count; ++right) {
            Formula remaining[GAME24_CARD_COUNT];
            int remaining_count = 0;
            int index;
            int operation_index;
            for (index = 0; index < count; ++index) {
                if (index != left && index != right) remaining[remaining_count++] = formulas[index];
            }
            for (operation_index = 0;
                 operation_index < (int)(sizeof(OPERATIONS) / sizeof(OPERATIONS[0]));
                 ++operation_index) {
                const Operation *operation = &OPERATIONS[operation_index];
                int reverse;
                for (reverse = 0; reverse <= !operation->commutative; ++reverse) {
                    int pool_marker = enumerator.pool_count;
                    remaining[remaining_count] = combine(
                        reverse ? formulas[right] : formulas[left],
                        reverse ? formulas[left] : formulas[right], operation);
                    if (remaining[remaining_count].term != NULL) {
                        enumerate(remaining, remaining_count + 1);
                    }
                    enumerator.pool_count = pool_marker;
                }
            }
        }
    }
}

int game24_find_all_solutions(const int cards[GAME24_CARD_COUNT], Game24SolutionSet *output)
{
    Formula formulas[GAME24_CARD_COUNT];
    int index;
    if (cards == NULL || output == NULL) return 0;
    memset(&enumerator, 0, sizeof(enumerator));
    memset(output, 0, sizeof(*output));
    enumerator.solutions = output;
    for (index = 0; index < GAME24_CARD_COUNT; ++index) {
        if (cards[index] < GAME24_MIN_CARD || cards[index] > GAME24_MAX_CARD) return 0;
        formulas[index].term = make_leaf(cards[index]);
        snprintf(formulas[index].expression, sizeof(formulas[index].expression), "%d", cards[index]);
    }
    enumerate(formulas, GAME24_CARD_COUNT);
    return output->count;
}
