# 《窗里有鱼》第二关 · Maya 与 UE 制作验证

[建模清单与拆分建议](assets.md)　／　[Maya 源场景](Joinery.ma)　／　[FBX 交换模型](Joinery.fbx)

这张小凳用来核对尺寸、零件拆分、材质和取景。它是游戏设计的结构样件。木销悬在榫头和凳脚之间，展示以后需要移动的零件。凳脚的榫眼有实际开口。销孔、分流隔梁、可通行的内部空间和交互碰撞尚未制作。

## 怎样看图

| Maya Software 整体 | UE 5.6.1 整体 |
| --- | --- |
| ![Maya 软件渲染](MayaProof.png) | ![UE 独立工程渲染](UEProof.png) |

下图在 UE 中靠近榫头，查看两半花纹、木销、红绳和凳脚开口。配色只用于分辨结构，手绘木纹、水下光影、飘带和水墨效果尚未在引擎内验证。

![UE 榫眼近景](UEJoinery.png)

## 本机实测

- Maya 2025.3 的 mayapy 可独立运行，FBX 与 mtoa 插件可加载。本次图像用 Maya Software 渲染。保留在 [maya_check.py](maya_check.py) 中的脚本可重建模型。未测试 Arnold 出图。
- 测试件以厘米建模。凳面宽 50、深 27，整体高 31.5。红绳稍突出，整个导出范围深约 27.76。FBX 回读得到 9 个网格、6032 个三角形，包围盒与导出前一致。
- UE 5.6.1（CL 44394996）在独立的 SeaCheck 临时项目中以 D3D11 启动，选择 RTX 4060 Laptop GPU，加载编辑器 Python，导入同一套 9 个网格并输出两张 1280 × 720 的 PNG。文件 [inspection.json](inspection.json) 包含实际边界和材质槽。模型用同一原点装配，正式制作需另行验证可动件枢轴。
- 仓库的 Bishan.uproject 声明使用 5.9，Doctor 在本机未找到该版本。保留原配置。此处验证了本机美术制作与离屏出图，正式工程的版本兼容、实时帧率、完整游玩和打包仍需另测。

## 复现

打开 Joinery.ma，选 Inspection1 摄像机即可查看测试取景。场景没有外挂纹理。需要重新生成时，使用 Maya 2025.3 自带的 mayapy，在短英文目录中运行 `mayapy.exe maya_check.py 新输出目录`。用新目录可避免同名测试文件被覆盖。

在 Windows PowerShell 中，从本目录运行下面的命令。按本机实际路径填写引擎根目录。脚本把 FBX 和 Python 复制到新建的临时目录，创建独立的 5.6 试验工程，完成后输出图片和目录路径。首次编译材质可能需要几分钟。

```powershell
.\Check-Scene.ps1 -EngineRoot 'D:\Study-\UE_5.6'
```

脚本不会打开或保存正式游戏关卡。引擎生成的缓存、日志和临时工程留在本地。
