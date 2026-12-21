# 雨落汴京

解压 [雨落汴京-MVP.zip](雨落汴京-MVP.zip) 后，用桌面 Chrome 打开其中的 `index.html`。从 GitHub 下载整仓源码或在本地克隆后，也可以直接打开仓库根目录的 `index.html`。保留原有目录结构，进度仅在当前页面有效。

第一次和队友一起改项目，可以看 [GitHub 协作速查](GITHUB_GUIDE.md)。

WASD 或方向键移动，E 交互，C 看线索，B 看见闻，Esc 关闭普通面板或打开菜单。也可以全程用鼠标点选。先点击人物会自动走近，点两侧路标可往返。拼字可拖放或点击。装筐时先点竹筐，再点果子，长按可连续装入。点筐里的货物可单独取回，点「查看底层」可调整被遮住的果子。

## 团队分工

| 改动 | 主要文件 |
| --- | --- |
| 食店接单和招牌 | src/scenes/shop.js |
| 街市问路、买茶 | src/scenes/market.js |
| 货郎、船工和桥面 | src/scenes/bridge.js |
| 对岸人物、证词对话 | src/scenes/tea.js |
| 找纸片和拼字 | src/games/lunchbox.js |
| 3D 食盒查看器（旋转/缩放/开合/拾取碎纸） | src/games/box3d.js、styles/box3d.css |
| 阿福的货担（装筐规则、立体场景） | src/games/sort.js、src/games/baskets.js、styles/packing.css |
| 推理、结局和结算 | src/games/delivery.js |
| 线索簿和见闻录 | src/ui/journal.js、src/ui/collection.js |
| 走动、视图与键鼠 | src/world.js、styles/world.css |
| 公共状态、对话框和拖放 | src/core.js、styles/panels.css |
| 小游戏样式 | styles/puzzles.css |

每个脚本用独立函数作用域，公共接口挂在 Game。为支持双击离线运行，按 index.html 顺序加载普通脚本。新增文件时在 world.js 前引入。重新开始会替换 Game.state，事件发生时再读状态。

场景以 Game.scenes 注册，actors 的 x、y 是相对画面的百分比，人物锚点为脚底中央。active 决定金色提示，action 处理交互，goal 返回任务提示，各场景可自由往返，交付前由 Game.canSolve 核对订单和调查进度。切换场景和关闭面板时刷新任务栏。

游戏内图片在 assets 下，scenes 为 16:9 背景，cast 为透明全身像，props 为透明道具。按原名替换 WebP 即可。工作区 art 保存定标原图和生成提示词。制作试玩包时，保留 `index.html`、`src/`、`styles/`、`assets/`、`vendor/` 和 `art/双层食盒3d.glb` 的相对路径。

## 水彩人物与卷轴界面

主角有正面、侧面和背面三张图，其他七位人物各一张。人物素材为透明 WebP，统一了画布高度和脚底留白。四张新版场景仍使用 `assets/scenes/` 下的原文件名，纸纹位于 `assets/ui/paper.webp`。

`index.html` 在基础样式之后加载 `styles/ink.css` 和 `styles/parchment.css`。卷轴样式覆盖首页、路标、导航、对话选项和小游戏按钮。调整界面时，试玩检查线索红点、选中态和键盘焦点。

## 3D 食盒查看器

食店掌柜处接过食盒、读完湿订单后，点「检查食盒」进入全屏 3D 查看器。鼠标拖动任意角度旋转、滚轮缩放；点盒盖或「掀开盒盖」按钮开盖，点抽屉或「拉开抽屉」按钮拉出下层。三片碎纸分别在盒顶（一眼可见）、开盖后的上层、拉开抽屉后的第二层，点击发光纸片拾取；集齐三片自动进入拼字。

模型为 `art/双层食盒3d.glb`（宋代朱红漆木双层提盒）。为兼容双击 `index.html` 离线运行（file:// 下浏览器禁止 fetch 本地 glb），three.js 与 GLTFLoader/OrbitControls 用 esbuild 打包成普通脚本 `vendor/three-bundle.js`（挂 `window.THREE` 等），glb 转 base64 内联在 `vendor/shihhe-glb.js`（`window.SHIHE_GLB_B64`，打开查看器时按需动态注入）；http 服务下则直接 fetch 原 glb。

更换模型后重新生成两个 vendor 文件（在装有 three 与 esbuild 的 node 环境）：

```bash
# 1. 打包 three（入口 import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';）
npx esbuild three-entry.js --bundle --format=iife --outfile=vendor/three-bundle.js
# 2. glb 转 base64 内联
node -e "const fs=require('fs');fs.writeFileSync('vendor/shihhe-glb.js','window.SHIHE_GLB_B64='+JSON.stringify(fs.readFileSync('art/双层食盒3d.glb').toString('base64'))+';')"
```

模型节点与开合参数（Lid 铰链枢轴、LowerDrawer 抽屉位移、碎片点位）见 `src/games/box3d.js` 顶部常量，换模型后需按新包围盒重新校准。

## 合并后试玩检查

1. 开局直接向右到茶棚，确认能自由往返且接单前不能交付。拼一部分字条后退出，用线索簿继续。
2. 询问周娘子，在桥上找阿福。检查连装、撤回、退出续玩和空间不足提示。深筐每层可装一包枣、一只梨、三颗桃，长筐装下余货。交货后确认线索簿出现「青」字。
3. 提前尝试交付，补齐三人的口味和随身物品。选错人后返回，重新核对再交付。
4. 看完父女结局，确认只增加 20 文。回城补看招牌、买茶，确认见闻齐全。再来一局应回到食店，初始 5 文。
