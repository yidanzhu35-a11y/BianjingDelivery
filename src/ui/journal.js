(() => {
  const {panel,choice,close} = Game;
  Game.interviewed = id => {
    const entry = Game.state.witnesses[id];
    return entry?.food && entry.carry;
  };
  Game.canSolve = () => Game.state.order && Game.state.assembled.length === 3 &&
    Game.state.mark && Object.keys(Game.guests).every(Game.interviewed);

  Game.newNote = key => {
    Game.state.unread.push(key);
    document.querySelector("#clues").classList.add("fresh");
  };

  Game.journal = () => {
    const s = Game.state;
    const mark = (key, text) => s.unread.includes(key) ? `<span class="new-note">${text}</span>` : text;
    const clues = [
      s.read && "湿订单　羊肉馒头 · 虹桥 · 茶",
      s.assembled.length === 3 && mark("order","夹层字条　二枚，勿姜"),
      s.across && mark("zhou","周娘子　桥对面也有一家茶棚"),
      s.unlocked.includes("fruit") && mark("fu","阿福　收餐人与「青」有关"),
      s.mark && mark("waiter","小满　捎口信的人说要认准青布包")
    ].filter(Boolean);
    const rows = Object.entries(Game.guests).map(([id,g]) => {
      const notes = s.witnesses[id];
      return `<tr><td>${g.name}</td><td>${notes?.food ? mark(id+"-food",g.taste) : "待问"}</td><td>${notes?.carry ? mark(id+"-carry",g.item) : "待问"}</td></tr>`;
    });
    const table = s.location === 3 || s.mark || Object.keys(s.witnesses).length ? `<table><tr><th>客人</th><th>口味</th><th>随身物品</th></tr>${rows.join("")}</table>` : "";
    s.unread = [];
    document.querySelector("#clues").classList.remove("fresh");
    const choices = [choice("返回街上",close)];
    if (s.location === 3 && !s.delivered) choices.push(choice("交付食盒",Game.deduce,true));
    if (s.delivered) choices.push(choice("查看结算",Game.summary,true));
    if (s.order && s.assembled.length < 3) choices.push(choice("继续检查",Game.lunchbox,true));
    panel("线索簿",`<div class="notes">${clues.join("<br>") || "去找食店掌柜接单吧。"}</div>${table}
      <p>${s.delivered ? "食盒已送达刘二郎手中" : Game.scenes[Game.route[s.location]].goal()}</p>`,choices);
  };
})();
