<div align="center">

# Make 24

一个由 C + WebAssembly 驱动的现代 24 点益智游戏

[English](./README_EN.md) · [更新日志](./CHANGELOG.md) · [License](./LICENSE.md)

![C](https://img.shields.io/badge/Core-C11-00599C?logo=c&logoColor=white)
![WebAssembly](https://img.shields.io/badge/Runtime-WebAssembly-654FF0?logo=webassembly&logoColor=white)
![TypeScript](https://img.shields.io/badge/Frontend-TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)
![pnpm](https://img.shields.io/badge/Package-pnpm-F69220?logo=pnpm&logoColor=white)
![License](https://img.shields.io/badge/License-AGPL--3.0-blue)

</div>

## 项目简介

Make 24 是一个运行在浏览器中的 24 点游戏。项目将求解、表达式验证、题目生成和去重等核心规则放在 C 中，通过 Emscripten 编译为 WebAssembly；界面、游戏流程和计时状态由 TypeScript 管理。

项目不仅提供传统 24 点玩法，还包含每日挑战、反向 24 点、限时生存和全部解法工具。计算核心使用精确有理数，不依赖浮点数近似；题目生成使用固定的跨平台伪随机算法，确保每日挑战在不同设备上保持一致。

## 功能一览

| 功能 | 说明 |
| --- | --- |
| 经典模式 | 从 1362 道已知有解题目中出题，使用四张数字牌和四则运算得到 24 |
| 每日挑战 | 根据本地日期生成固定题目，使用正计时秒表；当天首次完成后锁定至次日 |
| 反向 24 点 | 给出三个数字，从 1～13 中选择任意一个可以补成 24 的数字 |
| 限时生存 | 初始 60 秒，答对加时，答错或使用提示扣时并中断连胜 |
| 全部解法 | 自选四个数字，枚举经过结合律与交换律规范化后的所有本质不同解法 |
| 精确验证 | 检查表达式格式、数字使用次数、除零和最终结果，所有计算均使用有理数 |
| 结构化输入 | 数字牌只能使用一次；10～13 作为完整 token 删除，避免拆成单个数字 |
| 开发降级 | 缺少 WASM 时自动使用 TypeScript 引擎，便于首次启动和界面开发 |

## 技术栈

- C11：DFS 求解器、全解枚举器、表达式解析、精确计算和题库查询。
- WebAssembly：在浏览器中运行 C 核心。
- Emscripten：生成 WASM 与 JavaScript 胶水代码。
- TypeScript：游戏状态机、引擎适配器和 DOM 交互。
- Vite：开发服务器和生产构建。
- pnpm workspace：前端依赖与根目录命令管理。

## 架构设计

```text
┌──────────────────────────────────────────────────────────────┐
│                         Browser UI                           │
│  模式切换 · 数字输入 · 秒表/倒计时 · 解法列表 · 本地记录       │
└─────────────────────────────┬────────────────────────────────┘
                              │
                     GameSession 状态机
                              │
                      GameEngine 接口
                    ┌─────────┴─────────┐
                    │                   │
              WasmEngine          LocalEngine
                    │              开发环境降级
                    │
            Emscripten WASM API
                    │
┌───────────────────┴──────────────────────────────────────────┐
│                         C Core                               │
│  单解 DFS · 全解枚举 · 表达式验证 · 固定 PRNG · 题库二分查询   │
└──────────────────────────────────────────────────────────────┘
```

依赖方向保持单向：界面依赖状态机，状态机依赖抽象引擎，WASM 适配层再调用 C API。增加游戏模式通常不需要修改求解算法；替换底层实现也不需要改动界面。

## 项目结构

```text
24/
├─ core/
│  ├─ include/
│  │  └─ game24.h                 # 公共 C API 与数据结构
│  ├─ generated/
│  │  └─ table24.h                # 自动生成的 1362 道有解组合
│  ├─ src/
│  │  ├─ solver.c                 # 快速 DFS 单解求解器
│  │  ├─ all_solutions.c          # 全解枚举与规范化去重
│  │  ├─ expression.c             # 表达式解析和精确验证
│  │  ├─ generator.c              # 固定 PRNG、题库和反向题查询
│  │  └─ wasm_api.c               # WASM 导出边界
│  ├─ tests/
│  │  └─ test_game24.c            # C 核心回归测试
│  ├─ tools/
│  │  ├─ analyze_all_solutions.c  # 穷举 1820 个组合的容量分析工具
│  │  └─ generate_table.c         # 可复现生成 table24.h
│  └─ Makefile
├─ web/
│  ├─ src/
│  │  ├─ app/                     # 页面模板与图标
│  │  ├─ game/                    # 类型、随机数和游戏状态机
│  │  ├─ infrastructure/          # WASM/TypeScript 引擎适配器
│  │  ├─ styles/                  # 响应式样式
│  │  └─ main.ts                  # 浏览器入口和事件绑定
│  ├─ index.html
│  ├─ package.json
│  └─ vite.config.ts
├─ scripts/
│  ├─ build-wasm.ps1              # Emscripten 构建脚本
│  └─ test-core.ps1               # Windows C 测试脚本
├─ package.json
├─ pnpm-workspace.yaml
└─ CHANGELOG.md
```

## 环境要求

| 工具 | 建议版本 | 用途 |
| --- | --- | --- |
| Node.js | 20.19+ 或 22.12+ | Vite 与 TypeScript 工具链 |
| pnpm | 10+ | 安装依赖、运行 workspace 命令 |
| GCC | 支持 C11 | 编译和运行原生核心测试 |
| Emscripten SDK | 最新稳定版 | 编译 C 核心为 WebAssembly |

没有 Emscripten 也可以启动前端，此时右上角显示 `TS · DEV`，应用使用精选题目的 TypeScript 开发引擎。若要使用完整 1362 题库和 C 全解枚举器，需要构建 WASM。

## 快速开始

### 1. 安装依赖

```powershell
pnpm install
```

### 2. 启动开发服务器

```powershell
pnpm dev
```

访问：

```text
http://localhost:2424
```

### 3. 启用 C/WASM 引擎

安装并激活 Emscripten：

```powershell
git clone https://github.com/emscripten-core/emsdk.git C:\devtools\emsdk
cd C:\devtools\emsdk
.\emsdk install latest
.\emsdk activate latest
& ".\emsdk_env.ps1"
```

回到项目目录并构建：

```powershell
pnpm build:wasm
pnpm dev
```

生成文件：

```text
web/public/wasm/game24.js
web/public/wasm/game24.wasm
```

成功加载后，页面右上角显示 `C · WASM`。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动 Vite 开发服务器 |
| `pnpm test:core` | 使用 GCC 编译并运行 C 核心测试 |
| `pnpm test` | 执行 C 测试和 TypeScript 严格类型检查 |
| `pnpm build:wasm` | 使用 Emscripten 生成 WASM 运行时 |
| `pnpm build:web` | 只构建前端生产文件 |
| `pnpm build` | 依次构建 WASM 和前端 |

## 游戏规则

### 经典模式

1. 点击“开始游戏”显示题目。
2. 点击数字牌和运算符组成表达式。
3. 每张数字牌必须且只能使用一次。
4. 允许使用 `+`、`-`、`*`、`/` 和括号。
5. 表达式结果必须精确等于 24。

数字牌使用后会隐藏；删除对应 token 后重新出现。输入框为只读，避免手动输入题目之外的数字。

### 每日挑战

- 日期编码为 `YYYYMMDD`，再经过固定整数哈希和 xorshift32 随机序列。
- 同一天、同一版本下的题目保持一致。
- 点击开始后使用正计时秒表。
- 每日挑战禁止查看提示。
- 第一次成功提交后，将成绩写入 `localStorage`，当天不能重复挑战。

当前使用玩家本地日期。若未来接入全球排行榜，应由可信服务端提供挑战日期和题目编号。

### 反向 24 点

系统显示三个数字，玩家从 1～13 中选择一个补数。只要四个数组成的无序组合存在于有解题库中，即判定为正确。

核心不会为 13 个候选重复运行 DFS，而是将四个数字排序后，在 1362 条有序题库中进行二分查找，并用 13 位 bit mask 返回全部有效答案。

### 限时生存

- 初始时间：60 秒。
- 普通答对：增加 5 秒。
- 每第五次连胜：增加 8 秒。
- 答错：扣除 5 秒并中断连胜。
- 查看提示：每题最多一次，扣除 8 秒并中断连胜。
- 剩余时间上限：90 秒。
- 时间归零后显示独立结束面板和最终得分。

倒计时基于 `performance.now()` 和截止时间计算，不依赖可能漂移的逐秒递减。计时刷新只修改文本节点，不会重复重建按钮 DOM。

### 全部解法

选择四个 `1～13` 的数字后，C 枚举器会搜索全部运算顺序和括号结构，并对结果进行规范化去重。

去重规则包括：

- 将减法表示为带负号的加法项。
- 将除法表示为乘以倒数。
- 展平相邻的同级加法或乘法节点。
- 对同级子表达式的规范签名排序。

因此 `(a+b)+c`、`a+(c+b)` 等仅由结合律或交换律产生的表达式只保留一个。该去重不尝试证明分配律等更广泛的代数等价关系。

## C 核心 API

公共接口位于 [`core/include/game24.h`](./core/include/game24.h)。

| 接口 | 用途 |
| --- | --- |
| `game24_has_solution` | 判断四个数字是否存在解 |
| `game24_find_solution` | 返回一个可行表达式 |
| `game24_find_all_solutions` | 返回全部本质不同解法 |
| `game24_validate_expression` | 验证表达式、数字使用次数和结果 |
| `game24_generate_puzzle` | 根据固定随机状态生成题目 |
| `game24_reverse_answer_mask` | 返回反向题的全部有效补数 |

WASM 层只负责把这些能力转换为适合 JavaScript 调用的整数和字符串接口，不承载游戏规则。

## 算法与数据

### 精确有理数

每个中间值表示为：

```c
typedef struct {
    int64_t numerator;
    int64_t denominator;
} Rational;
```

每次运算后使用最大公约数约分，并统一分母符号。最终通过 `numerator == 24 * denominator` 判断结果，避免浮点误差。

### 题库

`core/generated/table24.h` 包含 `1≤a≤b≤c≤d≤13` 范围内全部有解无序组合，共 1362 条。完整无序组合共有：

```text
C(13 + 4 - 1, 4) = C(16, 4) = 1820
```

题库主要用于快速出题和反向题查询；自由输入和全部解法功能仍由求解器计算。

重新生成题库：

```powershell
gcc -std=c11 -O2 core/tools/generate_table.c -o core/build/generate_table.exe
.\core\build\generate_table.exe
```

### 全解容量验证

分析工具对全部 1820 个组合进行了枚举：

```text
maximum=22 cards=1,1,11,13 truncated=0
```

当前结果容量为 64，已覆盖现有规则下的最大值。

运行分析工具：

```powershell
gcc -std=c11 -O2 -Icore/include `
  core/src/solver.c `
  core/src/all_solutions.c `
  core/src/expression.c `
  core/src/generator.c `
  core/tools/analyze_all_solutions.c `
  -o core/build/analyze_all_solutions.exe

.\core\build\analyze_all_solutions.exe
```

## 测试与质量保证

```powershell
pnpm test
```

当前测试覆盖：

- 已知有解与无解题目。
- 单解求解和表达式验证。
- 错误数字、错误结果与除零。
- 每日种子的确定性。
- 题库生成结果必定有解。
- 反向答案 bit mask。
- 全解结果逐条重新验证。
- 最大解法组合 `1,1,11,13` 固定返回 22 条。
- TypeScript 严格类型检查。

## 生产构建

```powershell
& "C:\devtools\emsdk\emsdk_env.ps1"
pnpm build
```

前端产物位于：

```text
web/dist/
```

主分支提供标准静态构建。Deno Deploy 专用服务和纯文本 WASM 部署包维护在 `deploy/deno` 分支。

## 常见问题

### 页面显示 `TS · DEV`

说明 `web/public/wasm/game24.js` 不存在或加载失败。激活 Emscripten 环境并执行：

```powershell
pnpm build:wasm
```

然后重启 `pnpm dev` 并使用 `Ctrl + F5` 强制刷新。

### PowerShell 中执行 `pnpm` 时 Corepack 报错

确认 Node.js 和 pnpm 可用：

```powershell
node --version
pnpm --version
```

必要时执行：

```powershell
corepack enable
corepack prepare pnpm@10.12.1 --activate
```

### 修改 C 后页面仍运行旧逻辑

C 文件不会由 Vite 自动编译。重新执行：

```powershell
pnpm build:wasm
```

## 后续计划

- 为 1362 道题生成可复现的难度标签。
- 增加 WASM 与 TypeScript 引擎一致性测试。
- 增加浏览器端端到端测试。
- 增加每日挑战历史、连续完成记录和可选排行榜。
- 改进全解结果的排序、复制和分享体验。

## 许可证

本项目使用 [GNU Affero General Public License v3.0](./LICENSE.md)。如果你修改本项目并通过网络向用户提供服务，请注意 AGPL-3.0 对对应源代码提供义务的要求。
