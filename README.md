# 雨落汴京

用桌面 Chrome 打开 index.html。解压试玩包后保留目录结构，资源全部本地加载。进度仅在当前页面有效。

WASD 或方向键移动，E 交互，C 看线索，B 看见闻，Esc 关闭普通面板或打开菜单。也可以全程用鼠标点选。先点击人物会自动走近，点两侧路标可往返。拖放小游戏也支持点击。

## 团队分工

| 改动 | 主要文件 |
| --- | --- |
| 食店接单和招牌 | src/scenes/shop.js |
| 街市问路、买茶 | src/scenes/market.js |
| 货郎、船工和桥面 | src/scenes/bridge.js |
| 对岸人物、证词对话 | src/scenes/tea.js |
| 找纸片和拼字 | src/games/lunchbox.js |
| 货物分类 | src/games/sort.js |
| 推理、结局和结算 | src/games/delivery.js |
| 线索簿和见闻录 | src/ui/journal.js、src/ui/collection.js |
| 走动、视图与键鼠 | src/world.js、styles/world.css |
| 公共状态、对话框和拖放 | src/core.js、styles/panels.css |
| 小游戏样式 | styles/puzzles.css |

每个脚本用独立函数作用域，公共接口挂在 Game。为支持双击离线运行，按 index.html 顺序加载普通脚本。新增文件时在 world.js 前引入。重新开始会替换 Game.state，事件发生时再读状态。

场景以 Game.scenes 注册，actors 的 x、y 是相对画面的百分比，人物锚点为脚底中央。active 决定金色提示，action 处理交互，goal 返回任务提示，ready 控制向右通行。切换场景和关闭面板时刷新任务栏。

游戏内图片在 assets 下，scenes 为 16:9 背景，cast 为透明全身像，props 为透明道具。按原名替换 WebP 即可。工作区 art 保存定标原图和生成提示词。打包时选 index.html、src、styles、assets 即可。

## 合并后试玩检查

1. 开局直接往右，确认提示先找掌柜。拼一部分字条后退出，用线索簿继续。
2. 询问周娘子，在桥上故意放错一个果子，再分完六份。
3. 提前尝试交付，补齐三人的口味和随身物品。选错人后返回，重新核对再交付。
4. 看完父女结局，确认只增加 20 文。回城补看招牌、买茶，确认见闻齐全。再来一局应回到食店，初始 5 文。
