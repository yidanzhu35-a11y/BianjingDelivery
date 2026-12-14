(() => {
  const {panel,choice,image,talk,close} = Game;
  const pieces = ["二","枚，勿","姜"];
  function examine(part = "lid", message = "") {
    const s = Game.state;
    const views = {lid:"盒盖内侧",inner:"食盒夹层",base:"盒底"};
    const offsets = {lid:[31,38],inner:[80,59],base:[47,87]};
    const found = s.scraps.includes(part);
    const [left,top] = offsets[part];
    const hotspot = found ? "" : `<button class="corner" aria-label="取出纸片" style="left:${left}%;top:${top}%"></button>`;
    panel("检查食盒",`
      <p>${message || "翻看不同部位，找出露在外面的纸角。"}　${s.scraps.length} / 3</p>
      <div class="inspect">
        <img src="${image(part === "inner" ? "open" : "box")}" class="${part}" alt="${views[part]}">${hotspot}
      </div>`, [
        ...Object.entries(views).map(([key,name]) =>
          choice((s.scraps.includes(key) ? "✓ " : "") + name,() => examine(key),key===part)),
        choice("返回",Game.lunchbox)
      ]);
    if (!found) document.querySelector(".corner").onclick = () => {
      s.scraps.push(part);
      if (s.scraps.length === 3) puzzle();
      else examine(part,"找到了一张碎纸！再翻翻别处。");
    };
  }

  function puzzle(message = "按阅读顺序，把三片字条从左到右拼回去。") {
    const s = Game.state;
    const slots = pieces.map((text,i) =>
      `<span class="slot" data-target="${i}">${s.assembled.includes(i) ? text : "·"}</span>`).join("");
    const remaining = [2,0,1].filter(i => !s.assembled.includes(i));
    panel("拼合字条",`<p>${message}</p><div class="paper">${slots}</div>
      <div class="pieces">${remaining.map(i => `<button data-piece="${i}">${pieces[i]}</button>`).join("")}</div>
      <p>拖到对应位置，也可以按顺序点击碎片。</p>`);
    function place(key,target) {
      const index = Number(key);
      if (index !== Number(target)) return puzzle("这里读不通，换个位置试试。");
      if (!s.assembled.includes(index)) s.assembled.push(index);
      if (s.assembled.length < 3) return puzzle();
      talk("front","二枚，勿姜","两枚羊肉馒头，不加姜。再看那几个没被雨冲掉的字……虹桥、茶。先去街市的茶摊问问吧！",[
        choice("记入线索簿",close,true)
      ]);
    }
    Game.bindDrop(".slot",place);
    for (const button of document.querySelectorAll("[data-piece]")) {
      button.onclick = () => place(button.dataset.piece,pieces.findIndex((_,i) => !s.assembled.includes(i)));
    }
  }

  Game.lunchbox = () => {
    const s = Game.state;
    if (s.scraps.length === 3) return puzzle();
    panel("雨里的订单",`<p>食店掌柜交给你一张湿订单和一只漆食盒。</p>
      ${s.read ? '<div class="paper">羊肉馒头　…　虹桥　…　茶　…</div>' : ""}`,[
      choice(`<img src="${image("order")}" alt="">${s.read ? "已读订单" : "放大湿订单"}`,() => {
        s.read = true;
        Game.lunchbox();
      }),
      choice(`<img src="${image("box")}" alt="">检查食盒`,() => {
        if (!s.read) return Game.panel("雨水打湿了字迹","先看一眼订单，记下没被冲掉的字。",[
          choice("放大湿订单",() => {s.read = true; Game.lunchbox();})
        ]);
        examine();
      })
    ],{style:"inventory"});
  };
})();
