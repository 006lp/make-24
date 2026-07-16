#include "game24.h"

#include <stdio.h>

int main(void)
{
    Game24SolutionSet solutions;
    int maximum = 0;
    int maximum_cards[4] = {0};
    int truncated = 0;
    int a;
    int b;
    int c;
    int d;
    for (a = 1; a <= 13; ++a) {
        for (b = a; b <= 13; ++b) {
            for (c = b; c <= 13; ++c) {
                for (d = c; d <= 13; ++d) {
                    int cards[4] = {a, b, c, d};
                    int count = game24_find_all_solutions(cards, &solutions);
                    if (solutions.truncated) ++truncated;
                    if (count > maximum) {
                        maximum = count;
                        maximum_cards[0] = a;
                        maximum_cards[1] = b;
                        maximum_cards[2] = c;
                        maximum_cards[3] = d;
                    }
                }
            }
        }
    }
    printf("maximum=%d cards=%d,%d,%d,%d truncated=%d\n",
           maximum, maximum_cards[0], maximum_cards[1],
           maximum_cards[2], maximum_cards[3], truncated);
    return truncated == 0 ? 0 : 1;
}
