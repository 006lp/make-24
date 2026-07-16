# Make 24：24 点小游戏

这是一个以 C 作为规则与计算核心、以 TypeScript + Vite 作为浏览器前端的 24 点小游戏。C 核心可编译为 WebAssembly，前端通过稳定的 `GameEngine` 接口调用，因此游戏模式、界面和求解算法彼此解耦。

当前包含：

- 经典模式：使用四张牌构造结果为 24 的表达式。
- 每日挑战：通过固定日期种子保证同一天题目一致。
- 反向 24 点：给出三个数字，填写任意一个可以补成 24 的数字。
- 限时生存：初始 60 秒，答对加时、答错与提示扣时。
- 全部解法：自由选择四个 `1～13` 的数字，列出所有本质不同的表达式。
- 精确有理数计算：避免浮点误差。
- C 原生测试和 TypeScript 类型检查。
- WASM 缺失时的 TypeScript 开发引擎，方便首次启动项目。
- 按钮式结构化输入：数字牌只能使用一次，两位数作为整体删除，输入框禁止键盘编辑。

## 项目结构

```text
24/
├─ core/
│  ├─ include/game24.h       # 稳定的公共 C API
│  ├─ src/
│  │  ├─ solver.c            # DFS 求解器
│  │  ├─ all_solutions.c     # 全解枚举与规范化去重
│  │  ├─ expression.c        # 表达式解析与校验
│  │  ├─ generator.c         # 固定 PRNG、题库和反向题
│  │  └─ wasm_api.c          # 极薄的 WASM 导出层
│  └─ tests/test_game24.c    # C 核心测试
├─ web/
│  ├─ src/game/              # 游戏领域类型、随机数和会话状态机
│  ├─ src/infrastructure/    # WASM 与开发引擎适配器
│  ├─ src/app/               # 页面渲染
│  └─ src/styles/            # 响应式样式
├─ scripts/                  # Windows 构建与测试脚本
├─ legacy/table24.h          # 1362 道有解题库（原始代码归档于此）
├─ package.json              # pnpm 根命令
└─ pnpm-workspace.yaml       # pnpm workspace
```

依赖方向始终是：

```text
UI → GameSession → GameEngine 接口 → WasmEngine → C/WASM
                                  ↘ LocalEngine（仅开发降级）
```

新增游戏模式时优先修改 `web/src/game`，不需要修改求解器；替换求解算法时只需保持 `game24.h` 和 `GameEngine` 接口不变。

## 环境要求

- Node.js 20.19+ 或 22.12+
- pnpm 10+
- GCC（运行 C 测试）
- Emscripten SDK（生成 WASM，可稍后安装）

## 第一次启动

```powershell
cd 24
pnpm install
pnpm dev
```

浏览器打开 `http://localhost:2424`。如果还没有安装 Emscripten，页面右上角会显示 `TS · DEV`，所有模式仍然可以体验。开发引擎使用一组精选可解题；编译 WASM 后会自动切换到完整的 1362 道 C 题库。

## 安装并构建 WASM

从 Emscripten 官方仓库安装 emsdk 后，在当前 PowerShell 会话激活环境：

```powershell
git clone https://github.com/emscripten-core/emsdk.git
cd emsdk
.\emsdk install latest
.\emsdk activate latest
.\emsdk_env.ps1
```

回到项目目录：

```powershell
pnpm build:wasm
pnpm dev
```

成功后会生成：

```text
web/public/wasm/game24.js
web/public/wasm/game24.wasm
```

页面右上角会显示 `C · WASM`。

生成的 Emscripten 胶水脚本放在 Vite 的 `public/wasm` 中，并通过普通脚本标签加载；不要在 TypeScript 源码中使用 `import('/wasm/game24.js')`，因为 Vite 的 `public` 文件不会参与模块转换。

## 常用命令

```powershell
pnpm dev          # 启动前端开发服务器
pnpm test:core    # 编译并运行 C 测试
pnpm test         # C 测试 + TypeScript 类型检查
pnpm build:wasm   # 使用 Emscripten 生成 WASM
pnpm build:web    # 仅构建前端
pnpm build        # 构建 WASM（可跳过）和前端
```

## 核心设计说明

### 全部解法枚举器

“全部解法”模式参考 `legacy/24real.c`，但改为独立、可重复调用的核心模块。表达式树会把减法统一为带符号的加法、把除法统一为乘倒数，并将同级加法或乘法节点展平排序，因此能够消除交换律和结合律造成的重复，例如 `(a+b)+c` 与 `a+(c+b)` 只保留一个结果。

枚举器使用固定内存池，没有逐节点 `malloc` 和泄漏。原生分析工具穷举了 `1≤a≤b≤c≤d≤13` 的全部 1820 个组合：最大解法数为 22，对应 `1,1,11,13`，当前 64 条容量没有发生截断。

命令行重新验证容量：

```powershell
gcc -std=c11 -O2 -Icore/include core/src/solver.c core/src/all_solutions.c core/src/expression.c core/src/generator.c core/tools/analyze_all_solutions.c -o core/build/analyze_all_solutions.exe
.\core\build\analyze_all_solutions.exe
```

### 每日挑战

日期编码为 `YYYYMMDD`，再经过固定整数哈希。随机算法由项目自行实现，不依赖跨平台结果不一致的 `rand()`。挑战开始后使用正计时秒表且禁止查看提示；首次成功提交会将当天成绩写入 `localStorage`，当天不能再次开始，日期变化后自动解锁。当前采用玩家本地日期；未来若增加全球排行榜，应由服务器下发挑战日期。

### 反向 24 点

反向题不会只接受被移除的原数字。核心会测试 `1..13` 的全部候选，并以 13 位 bit mask 返回所有有效答案，避免玩家给出另一种正确答案却被误判。候选检测不会运行 DFS：四个数字排序后直接在 1362 条有序题库中二分查找，因此生成答案集合只需要少量表查询。答对后当前回合立即锁定，自动切题前重复点击提交不会重复计分。

### 生存模式

前端使用 `performance.now()` 和截止时间计算剩余时间，避免 `setInterval` 漂移。规则为：答对立即增加 `5s` 并在反馈信息中显示实际加时，连续第五题增加 `8s`，答错 `-5s`，提示 `-8s`，时间上限 90 秒。每道题最多查看一次提示；提示和答错都会中断连胜，切换到下一题后提示次数重置。倒计时归零时题目区会被醒目的结束面板替换，显示最终得分和“再来一局”入口。

### 输入与模式状态

所有模式初始处于等待状态，只有点击“开始游戏”后才生成并显示当前题目；生存模式也从这一刻开始计时。经典、每日和生存模式通过点击数字牌输入，每张牌使用后隐藏，删除对应 token 后重新出现。数字 `10`、`11`、`12`、`13` 作为一个完整 token 删除，不会退格成单个数字。反向模式通过 `1..13` 候选按钮选择答案。

经典、反向和生存模式分别维护独立的随机种子，因此切换模式时不会再共享同一道首题；每日挑战仍严格使用当天固定种子。

计时器采用局部 DOM 更新：每个 tick 只修改秒表文字和紧急颜色，题目与按钮仅在游戏状态真正变化时重新渲染，避免悬停边框闪烁或点击期间节点被替换。

## 后续建议

1. 为 1362 道题离线生成难度标签，让生存模式逐级抽题。
2. 将每日挑战成绩写入 IndexedDB，并增加连续打卡。
3. 增加 Playwright 端到端测试和 WASM/开发引擎一致性测试。
4. 若接入在线排行榜，题目编号和时间必须由服务端签发。
