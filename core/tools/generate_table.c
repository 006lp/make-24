#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXN 4

/* ---------- 表达式树（复用原 solver 的核心求值逻辑） ---------- */
typedef struct Term Term;
typedef struct { Term *t; int s; } Item;

struct Term {
    char op;
    int val;
    int cnt;
    Item items[MAXN];
};

/* 每次组合数不超过 5 (4叶子+若干内部节点)，用简单的池分配，避免频繁 malloc/free 拖慢 1820*组合数 的枚举 */
static Term pool[100000];
static int poolTop;
static Term *leaf(int v) {
    Term *t = &pool[poolTop++];
    t->op = 'N'; t->val = v; t->cnt = 0;
    return t;
}

static int flat(Term *t, char op, int sign, Item *out, int cnt) {
    if (t->op == op)
        for (int i = 0; i < t->cnt; i++)
            cnt = flat(t->items[i].t, op, sign * t->items[i].s, out, cnt);
    else
        out[cnt++] = (Item){t, sign};
    return cnt;
}

static Term *join(char op, Term *a, int sa, Term *b, int sb) {
    Item tmp[2 * MAXN];
    int c = flat(a, op, sa, tmp, 0);
    c = flat(b, op, sb, tmp, c);
    Term *r = &pool[poolTop++];
    r->op = op;
    r->cnt = c;
    memcpy(r->items, tmp, c * sizeof(Item));
    return r;
}

typedef struct { long long n, d; } Q; /* 用 long long 防止中间连除/连乘溢出 int */

static long long qgcd(long long a, long long b) {
    a = llabs(a); b = llabs(b);
    return b ? qgcd(b, a % b) : (a ? a : 1);
}
static Q qred(long long n, long long d) {
    long long g = qgcd(n, d);
    return (Q){n / g, d / g};
}

static int eval(Term *t, Q *out) {
    if (t->op == 'N') { *out = (Q){t->val, 1}; return 1; }
    Q acc = t->op == '+' ? (Q){0, 1} : (Q){1, 1};
    for (int i = 0; i < t->cnt; i++) {
        Q v;
        if (!eval(t->items[i].t, &v)) return 0;
        if (t->op == '+')
            acc = qred(acc.n * v.d + t->items[i].s * v.n * acc.d, acc.d * v.d);
        else if (t->items[i].s == 1)
            acc = qred(acc.n * v.n, acc.d * v.d);
        else {
            if (!v.n) return 0;
            acc = qred(acc.n * v.d, acc.d * v.n);
        }
    }
    *out = acc;
    return 1;
}

static char opchar(char top, int s) { return top == '+' ? (s > 0 ? '+' : '-') : (s > 0 ? '*' : '/'); }

typedef struct { Term *t; char e[64]; } F;
typedef struct { char top; int bs, comm; } Op;
static const Op OPS[4] = {{'+', 1, 1}, {'+', -1, 0}, {'*', 1, 1}, {'*', -1, 0}};

static F comb(F a, F b, const Op *o) {
    F r;
    r.t = join(o->top, a.t, 1, b.t, o->bs);
    snprintf(r.e, sizeof r.e, "(%.*s%c%.*s)",
             29, a.e, opchar(o->top, o->bs), 29, b.e);
    return r;
}

static int solved; /* 找到一个解就整体提前退出 */
static char solExpr[64]; /* 记录第一个命中的解法表达式 */

static void solve(F *arr, int n) {
    if (solved) return;
    if (n == 1) {
        Q q;
        if (eval(arr[0].t, &q) && q.d != 0 && q.n == 24 * q.d) {
            solved = 1;
            snprintf(solExpr, sizeof solExpr, "%s", arr[0].e);
        }
        return;
    }
    for (int i = 0; i < n && !solved; i++)
        for (int j = i + 1; j < n && !solved; j++) {
            F rest[4];
            int k = 0;
            for (int t = 0; t < n; t++)
                if (t != i && t != j) rest[k++] = arr[t];

            for (int oi = 0; oi < 4 && !solved; oi++)
                for (int rev = 0; rev <= !OPS[oi].comm && !solved; rev++) {
                    rest[k] = comb(rev ? arr[j] : arr[i], rev ? arr[i] : arr[j], &OPS[oi]);
                    solve(rest, k + 1);
                }
        }
}

static int has_solution(int a, int b, int c, int d, char *outExpr, size_t outSz) {
    poolTop = 0;
    solved = 0;
    solExpr[0] = '\0';
    F arr[4];
    int nums[4] = {a, b, c, d};
    for (int i = 0; i < 4; i++) {
        arr[i].t = leaf(nums[i]);
        snprintf(arr[i].e, sizeof arr[i].e, "%d", nums[i]);
    }
    solve(arr, 4);
    if (solved && outExpr && outSz > 0) snprintf(outExpr, outSz, "%s", solExpr);
    return solved;
}

int main(void) {
    int total = 0, ok = 0;
    /* 生成所有 1<=a<=b<=c<=d<=13 的多重集组合，共 C(16,4)=1820 种 */
    FILE *out = fopen("core/generated/table24.h", "w");
    if (!out) {
        perror("无法创建 core/generated/table24.h");
        return 1;
    }
    fprintf(out, "/* 自动生成: 1~13 内 4 张牌(允许重复, 不计顺序) 所有有解组合 + 一个具体解法\n");
    fprintf(out, " * a<=b<=c<=d, sol 是使用 a,b,c,d(顺序已固定) 拼出 24 的一种表达式，仅供提示/校验用\n");
    fprintf(out, " * 共 1362 条，由 core/tools/generate_table.c 穷举求解得到 */\n");
    fprintf(out, "#ifndef TABLE24_H\n#define TABLE24_H\n\n");
    fprintf(out, "typedef struct { unsigned char a, b, c, d; const char *sol; } Combo24;\n\n");
    fprintf(out, "static const Combo24 SOLVABLE_COMBOS[] = {\n");

    char expr[64];
    for (int a = 1; a <= 13; a++)
        for (int b = a; b <= 13; b++)
            for (int c = b; c <= 13; c++)
                for (int d = c; d <= 13; d++) {
                    total++;
                    if (has_solution(a, b, c, d, expr, sizeof expr)) {
                        ok++;
                        fprintf(out, "    {%2d,%2d,%2d,%2d, \"%s\"},\n", a, b, c, d, expr);
                    }
                }

    fprintf(out, "};\n\n");
    fprintf(out, "#define SOLVABLE_COMBOS_COUNT %d\n\n", ok);
    fprintf(out, "#endif /* TABLE24_H */\n");
    fclose(out);

    fprintf(stderr, "总组合数: %d, 有解组合数: %d, 无解: %d, 有解率: %.2f%%\n",
            total, ok, total - ok, 100.0 * ok / total);
    return 0;
}
