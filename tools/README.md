# 《窗里有鱼》开发环境

[创作文档](../docs/production/README.md) · [美术指南](../docs/production/art-direction.md) · [玩法设计书](../docs/production/gameplay.md) · [项目首页](../README.md)

**当前工程只提供启动环境。** 它打开引擎自带的空地图 `/Engine/Maps/Entry`。角色、关卡和双景渲染待设计评审后制作。想体验旧版请打开仓库根目录的 [index.html](../index.html)。

## 第一次使用

1. 安装 [Epic Games Launcher](https://dev.epicgames.com/documentation/en-us/unreal-engine/install-unreal-engine?application_version=5.9)。本人在官方窗口登录并阅读、确认许可。选择「虚幻引擎 → 库」，添加 **UE 5.9 正式版**（本轮选定 5.9.0），核对最终目录为 `D:\Epic\UE_5.9`。启动器和引擎是两个下载项。开发 Windows 版先保留核心文件及 Windows 支持，移动平台可在迁移前补装。
2. 克隆或解压到 `D:\Bishan\bishan-game`。直接在已有副本更新时，先保存自己的工作，再用 `git pull --ff-only`。项目里不分发 Epic 二进制、授权文件或账号信息。
3. 在 VS Code 里打开 [Bishan.code-workspace](../Bishan.code-workspace)，用“终端 → 运行任务”依次执行 **Bishan Check、Bishan Doctor、Bishan Smoke**。初次检查可能需要等待引擎初始化。两台电脑把 Doctor 输出的完整版本与 CL 号对齐，再开始互传二进制资产。先确认没有未保存的资产，再更新补丁。
4. 日常双击 [Start-Bishan.cmd](../Start-Bishan.cmd)，或执行 **Bishan Open**。编辑器显示空关卡属于预期。首次启动时在编辑器偏好设置里确认源代码编辑器为 Visual Studio Code。不要将创作内容保存到 Engine 路径。

### 每个任务检查什么

| 任务 | 成功的依据 | 依赖 |
| --- | --- | --- |
| Check | 读取工程 JSON、插件、工作区和设计文档，校验相对路径、起摆净距、抛物落点、折口、接缝和挂绳范围 | Windows PowerShell 5.1 即可。工作区默认构建快捷键 Ctrl+Shift+B |
| Doctor | 先做 Check，再找到安装完成的编辑器、命令行程序、打包工具与 5.9 版本文件，显示版本和 CL | 本机正式引擎文件 |
| Compiler | 实际编译、链接、运行一段使用 Windows API 的 x64 C++20 程序 | 本项目选用的 2022 Build Tools 17.14、MSVC 和 SDK。独立可跑 |
| Open | 向编辑器传入绝对工程路径并拉起进程。窗口能否完成加载还要看编辑器 | 仅打开工程无需先跑 Compiler |
| Smoke | 通过 Doctor 后用 UE 命令行加载工程，运行 Python，检查项目路径、引擎版本和空地图。退出码与本次新建的 JSON 报告均正确才算通过 | 真实编辑器、Python Editor Script 和 Editor Scripting Utilities 插件。无窗口，不测显卡和帧率 |
| Package | 通过 Smoke 后运行 BuildCookRun，生成独立目录并检查有非空 Bishan.exe | Windows Development 包，含调试文件，保留给开发排错 |
| Shipping | 运行同一套检查，构建 Windows Shipping 包，启用内容压缩、排除调试文件并把整个目录压成 ZIP | 自动报告压缩体积，超过 500 MB 时提示复核。空工程只用于测打包流程，不能直接参赛 |

在项目根目录也可以用 Windows PowerShell 执行，按需替换最后一个参数。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tools\Bishan.ps1 -Action Check
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tools\Bishan.ps1 -Action Doctor
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tools\Bishan.ps1 -Action Smoke
```

`Bypass` 只对本次脚本进程生效。脚本不请求管理员权限，也不更改系统策略。使用其他路径时可在同一个 PowerShell 窗口中先设置下面两个变量。显式指定引擎目录后，只检查该目录。

```powershell
$env:BISHAN_UE_ROOT = 'D:\Epic\UE_5.9'
$env:BISHAN_DATA_ROOT = 'D:\Bishan'
```

### 输出在哪里

| 路径 | 用途 |
| --- | --- |
| `D:\Bishan\Cache\DDC` 和 `D:\Bishan\Cache\Zen` | 启动进程使用的本地派生数据和 Zen 缓存路径。以引擎日志实际采用位置为准。Epic 登录信息、安装器和系统临时文件仍可能占用系统盘 |
| `D:\Bishan\Checks\Compiler` | C++ 检查产物 |
| `D:\Bishan\Checks\UE-<本次编号>` | editor.log 与通过时生成的 probe.json。失败时先查对应目录，脚本不会接受旧报告 |
| `D:\Bishan\Packages\Win64-<配置>-<时间>` | 每次打包的独立目录。正式提交前改用实际游戏地图、重新选构建配置、用另一台电脑复测 |
| `Unreal\Bishan\Saved\Logs` | 编辑器常规日志。本地排错使用，分享前去掉账号、绝对路径等个人信息 |

## 为什么定 5.9，为什么保留 VS Code

[Epic 在 2026 年 12 月 10 日发布 5.9](https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available?lang=zh-CN)，扩大了编辑器 Python 可操作范围。比赛版本锁在 5.9 正式系列，不追预览版。双景先验证同一坐标下两套材质和一条真正受碰撞约束的边界。第二台相机、离屏渲染或全套后处理的开销，等同画幅实测帧时间再决定。装上引擎并不会自动得到双景效果。

日常写代码沿用 [VS Code](https://dev.epicgames.com/documentation/en-us/unreal-engine/setting-up-visual-studio-code-for-unreal-engine)。[微软说明](https://code.visualstudio.com/docs/languages/cpp)里明确区分编辑器、扩展和编译器。C++ 模块需要 MSVC 编译、链接并使用 Windows SDK。选用 Build Tools 2022 17.14 的 x64/x86 C++ 工具，配 SDK 10.0.22621.0 或更高。对照 [Epic 的 5.9 工具链表](https://dev.epicgames.com/documentation/unreal-engine/setting-up-visual-studio-development-environment-for-cplusplus-projects-in-unreal-engine?lang=en-US)检查实际编译器版本，最低 MSVC 14.44.35211，避开 14.51。安装目录名和实际 cl.exe 文件版本可能不同。制作纯内容时可先不装完整开发环境。新增原生模块后另行验证 UBT 构建。

## 2026 年 12 月 30 日实测

| 项目 | 本轮结果 |
| --- | --- |
| 编辑器 | Epic 正式版 5.9.0，Build.version 的 CL 为 61469031。通过根目录启动脚本打开中文编辑器，在窗口和日志里均确认 Entry 地图加载。缓存进程识别了 D 盘的两项路径变量 |
| 工具链 | VS Code 作为编辑器。Build Tools 2022 17.14.47、cl.exe 19.44.35230 和 Windows SDK 10.0.22621.0 通过独立 Win64 编译、链接与运行检查。UE 打包时识别了这套 MSBuild |
| 工程检查 | Python 直接加载 /Engine/Maps/Entry.Entry 并检查 World 类型，核实工程路径、版本及地图名。此处避免依赖启动时还未扫描完的资源列表 |
| 开发包 | Win64 Development 的 BuildCookRun 返回 0。用独立的 Bishan.exe 启动，日志确认 RTX 4060 Laptop、Entry 地图进入运行状态，并正常退出 |
| 体积基线 | 本次空工程的 Shipping 目录约 386.2 MB，ZIP 为 232,727,601 字节。解压到新目录，26 个文件逐一比对一致，Bishan.exe 窗口正常响应。体积会随插件、地图和资源改变，不能用它预估最终成品大小 |

**中文编辑器日志。** 本机在编辑器启动时出现 13 条 `LogAutomationTest: Error: Condition failed`。同版本的独立空工程也重现。用 `-LogCmds="LogAutomationTest VeryVerbose"` 查看，涉及 `FUnifiedErrorTest_CreateErrorMessage`、`FUnifiedErrorTest_CreateErrorMessageWithContext` 和 `FStructuredLogFormatTest`。前两项在引擎源码中比较英文错误文本。用 `-culture=en` 临时启动本项目复核，三项均通过，退出码为 0。日常启动保留系统语言。其他错误仍须按各自的日志排查。

**实测范围。** 本轮验证了开发环境、工程启动和两个 Windows 构建配置。三幕尚在设计阶段，尚未验证正式关卡性能、手感、换机兼容性或手机运行。引擎文件、设备数据、临时日志、调试符号与空工程可执行包仅保留在开发机。

## 合作规则和故障定位

- 设计改动先跑 Check。[仓库工作流](../.github/workflows/check.yml)在推送、拉取请求和手动触发时执行同一项离线检查，无需在云端安装引擎。若动作参数有意调整，请同步更新玩法书、公式与 [Test-Design.ps1](Test-Design.ps1) 的检验样本。脚本按表行取数，增加列或重写关键段落也可能需要同步维护。样本能落到台面只证明给定状态的计算成立，完整操作要按玩法书 T01–T15 逐项试玩。
- 二进制 .uasset 和 .umap 同一时段各由一人编辑。文件和相应依赖要一起提交。开发初期优先提交小资产，批量导入前商量大文件存储与备份。缓存、安装器、日志、账号和导出包不推送。
- PC 阶段在 DefaultEngine.ini 中关闭 Android 文件服务和网络连接，保留空的 SecurityToken，避免自动写入本机令牌。改动该模块会影响预编译版的打包方式。迁移手机时先决定是否需要设备文件服务，凭据只放在本机。
- 关闭正在运行的游戏后再打包。用新的输出目录验证标题、进入、继续和退出。分发时保留整个包的相对目录，单独复制 Bishan.exe 不足以运行。ZIP 会生成在输出目录旁，脚本不会上传它。
- Doctor 兼容 LauncherInstalled.dat 和启动器单独生成的 .item 记录。Doctor 提示缺文件时，检查 Epic 下载是否完成、版本是否正确，必要时用库中的“验证”。首次加载失败时检查初始化日志与插件是否完整。Smoke 在 20 分钟超时后只结束自己启动的检查进程。切换正式地图时联动修改 DefaultEngine.ini、DefaultGame.ini、Test-Project.ps1、editor_probe.py 和 Bishan.ps1 的地图检查。
- [编辑器 Python](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python)只用于编辑器验证。这里只配置项目级脚本，不依赖外部 AI 服务或密钥。[Unreal MCP](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-mcp-in-unreal-editor) 属于可选的实验性编辑器功能，当前工作流没有添加客户端连接。
- [打包与自动化工具](https://dev.epicgames.com/documentation/unreal-engine/build-operations-cooking-packaging-deploying-and-running-projects-in-unreal-engine?lang=en-US) · [缓存设置](https://dev.epicgames.com/documentation/unreal-engine/using-derived-data-cache-in-unreal-engine?lang=en-US)。空工程的打包检查只能作为后续基线。真正的验收要从标题页一直玩到松绳结算。
