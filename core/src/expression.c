#include "game24.h"

#include <ctype.h>
#include <stdint.h>
#include <stdlib.h>

typedef struct {
    int64_t numerator;
    int64_t denominator;
} Value;

typedef struct {
    const char *cursor;
    int used[GAME24_MAX_CARD + 1];
    int invalid;
    int division_by_zero;
} Parser;

static int64_t gcd_value(int64_t a, int64_t b)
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

static Value reduce(Value value)
{
    int64_t divisor;
    if (value.denominator < 0) {
        value.numerator = -value.numerator;
        value.denominator = -value.denominator;
    }
    divisor = gcd_value(value.numerator, value.denominator);
    value.numerator /= divisor;
    value.denominator /= divisor;
    return value;
}

static void skip_spaces(Parser *parser)
{
    while (isspace((unsigned char)*parser->cursor)) {
        ++parser->cursor;
    }
}

static Value parse_expression(Parser *parser);

static Value parse_factor(Parser *parser)
{
    Value value = {0, 1};
    long number;
    char *end;
    skip_spaces(parser);
    if (*parser->cursor == '(') {
        ++parser->cursor;
        value = parse_expression(parser);
        skip_spaces(parser);
        if (*parser->cursor != ')') {
            parser->invalid = 1;
            return value;
        }
        ++parser->cursor;
        return value;
    }
    if (!isdigit((unsigned char)*parser->cursor)) {
        parser->invalid = 1;
        return value;
    }
    number = strtol(parser->cursor, &end, 10);
    parser->cursor = end;
    if (number < GAME24_MIN_CARD || number > GAME24_MAX_CARD) {
        parser->invalid = 1;
        return value;
    }
    ++parser->used[number];
    return (Value){number, 1};
}

static Value parse_term(Parser *parser)
{
    Value left = parse_factor(parser);
    for (;;) {
        char operator_char;
        Value right;
        skip_spaces(parser);
        operator_char = *parser->cursor;
        if (operator_char != '*' && operator_char != '/') {
            return left;
        }
        ++parser->cursor;
        right = parse_factor(parser);
        if (operator_char == '*') {
            left = reduce((Value){left.numerator * right.numerator,
                                  left.denominator * right.denominator});
        } else {
            if (right.numerator == 0) {
                parser->division_by_zero = 1;
                return left;
            }
            left = reduce((Value){left.numerator * right.denominator,
                                  left.denominator * right.numerator});
        }
    }
}

static Value parse_expression(Parser *parser)
{
    Value left = parse_term(parser);
    for (;;) {
        char operator_char;
        Value right;
        skip_spaces(parser);
        operator_char = *parser->cursor;
        if (operator_char != '+' && operator_char != '-') {
            return left;
        }
        ++parser->cursor;
        right = parse_term(parser);
        if (operator_char == '+') {
            left = reduce((Value){left.numerator * right.denominator + right.numerator * left.denominator,
                                  left.denominator * right.denominator});
        } else {
            left = reduce((Value){left.numerator * right.denominator - right.numerator * left.denominator,
                                  left.denominator * right.denominator});
        }
    }
}

Game24Validation game24_validate_expression(const int cards[GAME24_CARD_COUNT], const char *expression)
{
    Parser parser = {0};
    Value result;
    int expected[GAME24_MAX_CARD + 1] = {0};
    int i;
    if (cards == NULL || expression == NULL || *expression == '\0') {
        return GAME24_INVALID_EXPRESSION;
    }
    parser.cursor = expression;
    result = parse_expression(&parser);
    skip_spaces(&parser);
    if (parser.division_by_zero) {
        return GAME24_DIVISION_BY_ZERO;
    }
    if (parser.invalid || *parser.cursor != '\0') {
        return GAME24_INVALID_EXPRESSION;
    }
    for (i = 0; i < GAME24_CARD_COUNT; ++i) {
        if (cards[i] < GAME24_MIN_CARD || cards[i] > GAME24_MAX_CARD) {
            return GAME24_WRONG_CARDS;
        }
        ++expected[cards[i]];
    }
    for (i = GAME24_MIN_CARD; i <= GAME24_MAX_CARD; ++i) {
        if (expected[i] != parser.used[i]) {
            return GAME24_WRONG_CARDS;
        }
    }
    return result.numerator == 24 * result.denominator ? GAME24_VALID : GAME24_WRONG_VALUE;
}
