(() => {
  const palace = "故宫博物院藏 · 北宋张择端《清明上河图》卷";
  const records = {
    river:["虹桥与汴河","走上虹桥","scenes/market",
      "桥上挑担赶路，桥下满载行船。试着在画卷中找一找桥下的大船，再沿船头看向岸边。船上和岸上的人正一起应付过桥的险情。",palace],
    drink:["宋代茶饮","在街市点击茶摊买茶","cast/zhou",
      "天还没亮，有些茶坊就点起灯来。汴京有处清早的集市，人们在茶坊附近交易衣裳、图画和花环，天亮便散。旧曹门街还有供人夜游吃茶的茶坊。","孟元老《东京梦华录》卷二"],
    trade:["宋代商业","查看食店的招牌","scenes/shop",
      "店家怎样让过路人知道自己卖什么？再看《清明上河图》，沿街的招牌上能辨出字，摊头还摆着各样货物。读一读市招，就像沿着画里的街道逛了一圈。",palace],
    jobs:["汴京百业","把馒头送到客人手中","scenes/tea",
      "从河边走到城门，一件货物要经多少双手？找找船上的水手、路上的脚夫和街边的商贩。他们在画卷里相隔几步，做的活儿却各不相同。",palace],
    fruit:["宋代果品","帮阿福装满两筐果子","props/pear",
      "汴京的梨有几种吃法？孟元老记下冬日夜市有鹅梨、石榴，也写到街巷有人卖蒸梨枣。阿福筐里的果子，换个做法就能端出一碗热食。","孟元老《东京梦华录》卷三"]
  };

  Game.unlock = id => {
    if (Game.state.unlocked.includes(id)) return;
    Game.state.unlocked.push(id);
    if (!document.querySelector("dialog").open) Game.toast("见闻录收录 · " + records[id][0]);
  };

  Game.collection = id => {
    const unlocked = Game.state.unlocked;
    id ??= unlocked[0] || "river";
    const [title,hint,asset,body,source] = records[id];
    const entries = Object.entries(records).map(([key,[name]]) =>
      `<button data-entry="${key}" aria-pressed="${key===id}">${unlocked.includes(key) ? "◆" : "◇"}　${name}</button>`);
    const page = unlocked.includes(id) ?
      `<img src="assets/${asset}.webp" alt="${title}游戏插画"><p>${body}</p><small>游戏插画 · 参考出处<br>${source}</small>` :
      `<p>尚未收录</p><p>寻访提示 · ${hint}</p>`;
    Game.panel("汴京见闻录　" + unlocked.length + " / 5",`
      <div class="book"><aside>${entries.join("")}</aside><article><h3>${title}</h3>${page}</article></div>`,
      Game.state.delivered ? [Game.choice("查看结算",Game.summary),Game.choice("继续逛逛",Game.close,true)] : []);
    for (const button of document.querySelectorAll("[data-entry]")) {
      button.onclick = () => Game.collection(button.dataset.entry);
    }
  };
})();
