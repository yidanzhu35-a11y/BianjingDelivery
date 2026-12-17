(() => {
  const {panel,choice,image,talk,close} = Game;
  const pieces = ["二","枚，勿","姜"];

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
  Game.puzzle = puzzle;

  Game.lunchbox = () => {
    const s = Game.state;
    if (s.scraps.length === 3) return puzzle();
    const found = s.scraps.length;
    panel("雨里的订单",`<p>食店掌柜交给你一张湿订单和一只漆食盒。</p>
      ${s.read ? '<div class="paper">羊肉馒头　…　虹桥　…　茶　…</div>' : ""}
      <p class="lunchbox-progress">食盒里的碎纸　${found} / 3</p>`,[
      choice(`<img src="${image("order")}" alt="">${s.read ? "已读订单" : "放大湿订单"}`,() => {
        s.read = true;
        Game.lunchbox();
      }),
      choice(`<img src="${image("box")}" alt="">${found ? "继续检查食盒" : "检查食盒"}`,() => {
        if (!s.read) return Game.panel("雨水打湿了字迹","先看一眼订单，记下没被冲掉的字。",[
          choice("放大湿订单",() => {s.read = true; Game.lunchbox();})
        ]);
        Game.box3d();
      },true)
    ],{style:"inventory"});
  };
})();
