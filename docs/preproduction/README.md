# 窗里有鱼 · 叩叩与外婆的红绳

**璧山大圆祥博物馆｜单人休闲解谜｜美术与玩法预研**

下载仓库并解压，双击本目录的 [index.html](index.html)。先翻看主视觉和角色动作，再选「双景试映」。在画面上左右拖动，点击「叩两下」，等门里应一声，再点「看门后」。方向键翻页，分界线获得焦点时方向键微调水墨范围，F 键放大画面。

![双景试映截图，左侧为水墨记忆，右侧为展厅暮光](preview.jpg)

本页记录早期美术与交互试验。七幅概念插画由 ImageGen 辅助创作。双景预览把两幅门景对齐，叠加实时 WebGL 小鱼、敲击声和扩散效果。当前网页三关与结局见[守护篇](../../guardian.html)，原来的[窑火篇](../../index.html)独立保留。下文为当时的提案，新版水墨配色及剧情以[守护篇手册](../../v2/world.md)为准。

## 一根绳子讲完一个故事

> 小时候，我够不着门环。外婆给我系了根红绳。
>
> 我每长高一点，她就把绳子系短一点。

多年后，女孩带着自己的孩子来到大圆祥博物馆。她在一排老门里认出四道熟悉的刻痕。孩子踮脚的那一刻，碗沿上的小鱼游进了木雕。

鱼先找到花影，再把木梁合上，最后来到两扇门前。小孩的手影还差一点才能够到绳结。**最后一次操作是把绳子放长。** 两声短叩，一声回应。回忆里，外婆把绳子放进女孩的小手。回到今天，女孩已经长大，正俯下身把手递给自己的孩子。

![外婆把红绳交给孩子，青花碗留在窗台](memory.webp)

**取材边界**　大圆祥博物馆入驻原天福碗厂，馆藏包括巴蜀古建筑木雕和石雕。展厅、门神门和木构件给出空间与造型依据。馆方开展过拓印和榫卯体验，可把接触纹样、理解结构转化为操作。[博物馆介绍](https://www.cq-dyx.com/) · [馆藏资料](https://www.cq-dyx.com/zpx/cp/) · [人民网重庆频道报道](https://cq.people.com.cn/n2/2023/1211/c367668-40673147.html)

祖孙、青花鱼与门框上的刻痕均为虚构。画面采用幻想比例，所有拼合、敲击都发生在木雕记忆里。实地采风时优先核对门神构图、窗棂投影、撑拱受力方向与旧厂房的采光，留好自摄素材和许可记录。

## 角色提案 · 叩叩

![初见门环](hero.webp)

名字取自尾环落在木头上的声音。白瓷圆身联系旧碗厂，青花四瓣纹呼应花窗，尾巴直接长成一只中空铜门环。额头一点朱印与红绳在水墨态继续保留。删掉所有装饰后，仍应能从“一大实圆、一小空圆”认出它。

![角色动作修订稿](model.webp)

| 美术检查 | 动作与读图标准 |
| --- | --- |
| 剪影 | 侧身缩到 64 像素宽，仍能看清环孔。正面转身压短时间，避免尾环长期藏在身后。 |
| 材质 | 瓷鱼用乳白大色面和蓝紫反光，铜环以一小段金色亮边读出弧度，木头露出旧漆底色。 |
| 动作 | 鱼先转身，尾环带一点滞后再落木。第一下轻，第二下短。它停住等回答，红绳最后静下来。 |
| 反馈 | 每次叩击有亮缝，回应更长。静音时也能数出两问一答。 |

## 三关只教一个动作

沿用「叩一下，看看环境怎么回答」的规则。第二关引入纵深，第三关引入可移动的画面边界。三关都只有一尾可控小鱼。

### 壹 · 花窗借影

![花窗借影的横版构图](lattice.webp)

横版第一屏把鱼、缺口和窗格同时交代清楚。第一次叩窗让一片花影落在脚下。第二处有两扇窗，每叩一次，当前窗转过四分之一圈。当两片牡丹影在缺口处连续，影子就能承重。踩空从最近的撑拱重试。过关时，花影在纸面留下第一道拓印。

### 贰 · 榫卯归位

![榫卯归位的纵深构图](tenon.webp)

镜头降到鱼身后。正面看似对齐的木梁，游到侧面才会看见深浅差。先从侧面辨别榫头的方向，调整到正确的榫眼前，再叩入。方向错时轻轻回弹，接近吻合时缝隙漏出细光。两段梁接好，鱼游向门神门。

### 叁 · 门里有人

[暮色原画](threshold.webp) · [同构水墨原画](wash.webp) · [可拖动的本地预览](index.html#door)

固定正面镜头，一扇门同时呈现两个年代。暮色里的木撑拱只能走到半途，水墨中的花影补上最后一段路。玩家移动边界，让实体梁与花影在同一高度接上。越过接缝后，按最低的刻痕把红绳放到孩子够得到的位置。最后叩门，水墨从门环外扩，红绳保留朱色。

后续试玩要验证三件事。玩家能否在第一次跳跃前看懂落脚点，能否在第二关主动绕到侧面，能否在没有对白的情况下想起为什么要放长红绳。

## 把笔触放进空间

- **构图**　前景用深色木梁压住边角，中景让人物和可走的亮边清楚分开，远景用成排花窗和蓝雾表现旧厂房的纵深。杏橙夕光只照到几个可读的大面。
- **三渲二**　沿木纹布置粗平笔，转角留干笔擦痕。用少量明暗色阶建立体积，侧面有蓝紫冷反光。让笔触贴着模型走，转镜头时检查木纹是否滑动。角色与交互点细画，背景减笔。
- **水墨**　通关时让墨从接触点吃进纸纤维。门缝、环孔、四道刻痕和绳结是两种画面共同的定位点。正式生产从同一镜头导出两套着色，避免切换时门框跳动。

| 环节 | 现有试验 | 制作建议 |
| --- | --- | --- |
| 第一关 | 横版概念稿与旧 Canvas 小样 | Canvas 2D 分多层绘制，统一鱼身锚点、影桥轮廓和碰撞数据。 |
| 第二关 | 有透视的概念稿，角色已能实时转身 | 在 H5 中用 Three.js 加载 GLB。先做一个方榫、一截梁和限角相机，碰撞用简化几何体。 |
| 第三关 | 两幅画加单个 3D 角色，拖动分界线能切换画风 | 保留同一套输入、角色与任务状态。锁定镜头，按边界裁切两种场景。用同一条边界判断脚下的支撑物，脚下平台即将消失时先卡住边界并提示。 |
| 通关 | [gallery.js](gallery.js) 用低分辨率噪声遮罩从右环扩散，Web Audio 合成三声敲击 | 需要动态场景时再切换为双渲染目标过渡。普通游玩期间只画可见区域。 |
| 角色 | [koukou.js](koukou.js) 生成网格，用分段光照、附着在模型上的笔触和朱色保留测试材质 | 定稿后再制作手绘贴图、尾环枢轴、甩尾与收势动画。无 WebGL 环境可看两张门景和转场。 |

## 可借鉴的技能和开源实现

下列是给美术、程序和测试的选读清单。本次仅查阅，没有安装外部技能或引入示例素材。预览可离线运行。

| 先看哪些技能 | 应用到本项目 |
| --- | --- |
| [OpenAI Game Studio](https://github.com/openai/plugins/tree/main/plugins/game-studio) 的 [web-game-foundations](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/web-game-foundations/SKILL.md) 和 [sprite-pipeline](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/sprite-pipeline/SKILL.md) | 让单人操作与画面绘制分开。第一关用同一角色原点核对转身、叩击和落地。 |
| [web-3d-asset-pipeline](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/web-3d-asset-pipeline/SKILL.md) 和 [three-webgl-game](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/three-webgl-game/SKILL.md) | 确定 DCC 到 GLB 的比例、轴向、枢轴和简化碰撞。优先试做能严丝合缝插入的榫头。 |
| [Three.js Shaders](https://github.com/CloudAI-X/threejs-skills/blob/main/skills/threejs-shaders/SKILL.md) 和 [Postprocessing](https://github.com/CloudAI-X/threejs-skills/blob/main/skills/threejs-postprocessing/SKILL.md) | 在材质里做沿木纹的笔触，屏幕空间只负责纸墨扩散。根据项目锁定的引擎版本核对接口。 |
| [game-playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md) 和 [Playwright CLI](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md) | 用鼠标、键盘、触控分别重放关卡。重点捕捉跨界时的穿模、掉落和重复结算。 |

| 开源实现 | 借鉴点与限制 |
| --- | --- |
| [Three.js 双场景比较源码](https://github.com/mrdoob/three.js/blob/r180/examples/webgl_multiple_scenes_comparison.html#L159-L163) · [交互示例](https://threejs.org/examples/webgl_multiple_scenes_comparison.html) | 最先试这个。共享镜头，按滑块位置设置裁切矩形。碰撞切换仍需游戏自行处理。 |
| [RenderTransitionPass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/RenderTransitionPass.js#L242-L255) · [Sobel 示例](https://github.com/mrdoob/three.js/blob/r180/examples/webgl_postprocessing_sobel.html#L93-L104) | 用遮罩混合两套渲染结果。只在门框等大轮廓尝试边缘提取，避免把所有笔触都变成黑线。 |
| [Memory Fading Into Watercolor](https://github.com/iamtechartist/memory-fading-into-watercolor/blob/0bcc7cedfa9b0323437d746916174c9bba34026e/index.html#L394-L440) | 研究像素之间的湿边传播。改为从右门环播种，按画布宽高比校正半径。 |
| [WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation/blob/master/script.js#L1441) | 只在需要墨随玩家手势流动时考虑。先在移动设备测算多轮迭代的代价。 |
| [Three.js 静态场景碰撞](https://github.com/mrdoob/three.js/blob/r180/examples/games_fps.html#L195-L217) · [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | 借鉴静态展厅与角色胶囊体的分离。可动木榫保留独立碰撞体。 |

引用的 Three.js 源码固定在 r180，方便复查。选读技能和示例各有版本，集成前应按实际依赖核验。上述引擎与特效仓库采用 MIT 许可，若后续实际复用代码，随项目保存对应版权及许可声明，并分别核对图片、模型和音频的授权范围。

[本轮生成指令与修订记录](prompts.md) · [回到仓库首页](../../README.md)
