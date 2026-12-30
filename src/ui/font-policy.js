(() => {
  // Unicode cmap of the original Planschrift P1 webfont.
  const legacyGlyphs = new Set(
    " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnop" +
    "qrstuvwxyz{|}·×—“”…‹›→⇧⇩◆◇　、。《》「」一万三上下不与专且世业东两个丫中串主么义乐也书买了事二于亏互些交享京亮人什仅仍从他付代以们件任" +
    "优伙位住体何余作你使供依侧便保信修倒值偏做停储像儿允元先光免兜入全共关兴其具兼内再写冬冲决准凉凑几出击分刘刚初删别到制刷前剥剩功加动劳勿包化北匹千半华单卖博占卡" +
    "即却卷原去参又双发取变口句另只叮可右叶号吃各合同名后向否吧听启呀告呢周味和咐品响哎哟哪商啦喝嘱器囊回固图圈在地场坊坐型城堆塞境增墨声壹处复外多夜大天太夫失头夹套" +
    "女她好始姑姓委姜娘子字存孟安宋完定实审客宣宫家容察寸对寻导封将小少尚就尺尼局层屉屏展属岸工左差己已巷巾市布带帧帮幌干并序应底店度建开式引张弧弹当录彩影往径待得微" +
    "心必快态怎急性恢息您情想意感慢戏成我或截所扁手才打托扛扫找承把投报抽担拉拖招拦拨择拼拽拾挂指按挑挡捎换据掀掉掌排探接推描提插搁搭摆摊撑撤操收改放故效散数整文料新" +
    "方旁旋无日旧早时明易是显晕普景暖曹替最有望朝期未本机杆李材条来板构析枚果枝枣某柜查标栏树样核根格桃桅框桌桥梦梨检棚榴模橘次歇正步歪段水汇汴没河沿法洇活测浏浮消淋" +
    "深混添清游湿滚满滤漆灯灵点烦烫热照爹爽片牌物特独率玩环现生用由画界留白百的盏盒盖目直相看眼着瞧知石码破确碎碗示福离种移程稳究空突窄窗立章端竹符第等筐签算管箱篙簿" +
    "素索紧红纸纹线终经结绕给统绢继续缀编缘缩罩置署羊翻老考者而联肉背胶能脑脚腾腿自舆舱船色花若茶菜落蒸藏虹蜜行街衣补表衫袋被袱裁装裳西要覆见观视览觉角解计订认让记讲" +
    "许论访证评诉试话该语说请读谁调谈象败货质贩贴赖走赶起趁超跑距跟路跳踮身车转轮轴轻载辑输辨边达过近返还这进远连迹退送选透逐递通逛逻道遮避那郎部都配酬醒里重金鉴钮铰" +
    "铺链错键长门闭问闲间闻阅阵阶阻阿附陈限院除险随隐隔集雨需露青非靠面鞋音顶顺须领风食餐饭饮馅馒香高鹅黄黑默齐！（）＋，：；？"
  );
  const needsSong = text => [...text].some(char =>
    !/\s/u.test(char) && !"✎💬↗".includes(char) && !legacyGlyphs.has(char));
  const excluded = "script, style, svg, canvas, [hidden], dialog:not([open])";
  const panelSelector = "dialog, #box3d";
  const lineSelector = "button, h1, h2, h3, h4, p, label, li, td, th, summary, output";
  const signLineSelector = ".shop-signboard-copy strong, .shop-signboard-copy b, .shop-signboard-prices > span, .shop-signboard-copy small";
  const headingByPanel = new WeakMap();
  let previousLines = new Set();
  let previousPanels = new Set();

  function lineFor(element) {
    const signLine = element.closest(signLineSelector);
    if (signLine) return signLine;
    const line = element.closest(lineSelector);
    if (line) return line;
    return element.closest(".rv-frag")?.parentElement || element;
  }

  Game.syncTextFonts = () => {
    const panels = new Map([...document.querySelectorAll("dialog[open], #box3d:not([hidden])")].map(panel => [panel,false]));
    const lines = new Map();

    function record(element,text) {
      if (!text.trim() || element.closest(excluded)) return;
      const panel = element.closest(panelSelector);
      const review = element.closest(".rv-root");
      if (panel && !review) {
        if (panels.has(panel) && needsSong(text)) panels.set(panel,true);
      } else {
        const line = lineFor(element);
        lines.set(line, Boolean(lines.get(line) || needsSong(text)));
      }
    }

    const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement) record(node.parentElement,node.nodeValue);
    }
    for (const input of document.querySelectorAll("input[type=text], textarea")) {
      record(input,input.value || input.placeholder || "");
    }

    const markedLines = new Set([...lines].filter(([,needs]) => needs).map(([line]) => line));
    for (const line of previousLines) {
      if (!markedLines.has(line)) line.removeAttribute("data-reading-font");
    }
    for (const line of markedLines) line.setAttribute("data-reading-font","");
    previousLines = markedLines;

    for (const panel of previousPanels) {
      if (!panels.has(panel)) {
        panel.removeAttribute("data-reading-font");
        headingByPanel.delete(panel);
      }
    }
    for (const [panel,needs] of panels) {
      const heading = panel.querySelector("h2, .box3d-title, .knowledge-viewer-tools");
      // Keep a page on the reading font once any step needs it, until a new page opens.
      const samePage = headingByPanel.get(panel) === heading;
      const useSong = needs || (samePage && panel.hasAttribute("data-reading-font"));
      panel.toggleAttribute("data-reading-font",useSong);
      headingByPanel.set(panel,heading);
    }
    previousPanels = new Set(panels.keys());
  };

  new MutationObserver(Game.syncTextFonts).observe(document.body,{
    subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:["hidden","open"]
  });
  document.body.addEventListener("input",Game.syncTextFonts);
  Game.syncTextFonts();
})();
