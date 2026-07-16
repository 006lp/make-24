CC ?= gcc
CFLAGS ?= -std=c11 -O2 -Wall -Wextra -Wpedantic
INCLUDES = -Iinclude
SOURCES = src/solver.c src/all_solutions.c src/expression.c src/generator.c

.PHONY: test generate-table clean

test: build/test_game24
	./build/test_game24

generate-table: build/generate_table
	cd .. && ./core/build/generate_table

build/generate_table: tools/generate_table.c
	mkdir -p build
	$(CC) $(CFLAGS) tools/generate_table.c -o $@

build/test_game24: $(SOURCES) tests/test_game24.c
	mkdir -p build
	$(CC) $(CFLAGS) $(INCLUDES) $(SOURCES) tests/test_game24.c -o $@

clean:
	rm -rf build
