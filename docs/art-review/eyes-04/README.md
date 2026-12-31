# 窗里有鱼 · 贰　水下初醒

第二关开场的三张第一人称美术评审静帧。尚未接入游戏。

下载后打开 [index.html](index.html) 查看。点「顺序预览」可连看三张分镜。按左右键、数字键 1 至 3 或点击下方标题可切换。

## 01　睁眼

叩叩在一片朱红中醒来。上下边缘的暗影慢慢退开，几尾银鱼从亮处经过。玩家看清它们的时候，就能控制叩叩。

![睁眼](wake.png)

## 02　穿过飘带

游近时，两层飘带依次让开。前面的黑色笔锋掠过视野，后面的字还留在原处。银鱼转向右前方，带出一条可以自己游过去的弯道。玩家停下时，飘带随水流轻摆，留出可看清笔迹的时间。

![穿过飘带](pass.png)

## 03　看见小凳

穿过最后一道缝，朱红从整片带面缩成凳脚上的一根红绳。绳结旁露出半朵花，引出榫卯谜题。

![看见小凳](reveal.png)

## 书法取样

- 笔迹来自美术总监提供的大圆祥博物馆现场照片。模型从照片的六处可见区域读取明暗，以墨迹遮罩映射到弯曲带面。保留每段自上而下的笔画次序，不识字重排，也不补写缺字。最初草图中的自拟题字已撤下。
- 照片只拍到部分内容，少量片段在前后景中复用。相机角度、带面扭转、取景和原照片清晰度会影响露出的笔画。这套分镜只呈现实拍可见片段，无法据此还原每幅完整原文和展厅原始排列。
- 飘带是零厚度双面曲面。近、中、远三层的宽度在第一次试模基础上分别收窄了约 29%、23%、16%。光从布面透过去，密处偏暗，薄处显亮。水下展厅和鱼群延续游戏的记忆幻境设定。
- 归档仅保留评审图、展厅底图、渲染底稿和说明。实拍原件、人物照片、独立笔迹贴图和本地路径均不随项目分发。

## 制作底稿

常规浏览只需打开对照页。若需重绘，可从仓库根目录在本机启动静态服务器，访问本目录的 [studio.html](studio.html)，选择相同的 1080 × 1440 实拍，按 1、2、3 查看。需要支持 WebGL 2 的浏览器。实拍只在本地浏览器内作为材质输入使用。模型和绘制参数见 [model.js](model.js)。

水下空廊用内置 imagegen 生成，末镜展厅沿用上轮 [arrival.png](../eyes-03/arrival.png)。三张成图均由独立三维飘带模型渲染，展厅采用静态绘景。最终空廊生成提示词如下。

```text
A single luminous 16:9 landscape environment matte for a 3D painted underwater game, for a separate true 3D geometry pass. The supplied image sets the exact art direction, palette and location (old ceramics factory turned Chinese museum underwater). Paint a NEW CAMERA ANGLE in a vast unoccupied aisle INSIDE THE SAME HALL, in first-person at the eye height of a tiny fish. EXCLUDE ALL central props: THE STOOL AND BOWL ARE NOW BEHIND THE CAMERA, completely invisible. No furniture. No ribbons or banners of any kind and absolutely no text. Large serene blue-green midwater expanse in which there is a winding S of tiny warm silver fish turning towards a soft pool of sunlight right of centre. The silver shoal starts low near the middle left and gradually shrinks as it recedes into the middle distance. It should not look like a drawn line. The upper right glows from shafted golden sunlight crossing the broken triangular roof trusses and rippled surface. The light in the central negative space is teal behind the golden fish. Clear particulate blue-green depth fog. Background left and right sides: tall aged warm brick columns framing arched window silhouettes, a few distant suspended square carved Chinese wooden windows each with one relief peony in its centre as in reference, a brass knocker on a single old carved door far in the background. Keep the centre of the composition open and bright with clear water. Glowing gold caustic streaks extending toward foreground across a shallow sandy slab floor with small clumps of seaweed in the lower corners, quiet shadows at lower left, rich pictorial textures, painterly hand-brushed gouache over dimensional cel-shaded forms. Sparse clear air bubbles at extreme sides, NO person, no arms or fins of player, no UI or watermark, never include any writing, no foreground obstacles, no ornaments above text, no cloth. No stool, chairs, benches, other furniture. No fabric, red ribbons or red strips. This is ONLY a background environment.
```
