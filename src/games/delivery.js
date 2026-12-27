(() => {
  const {choice,close,talk,panel} = Game;
  const facts = ["青色衣裳","不加姜","多加姜","青布包","两枚馒头"];

  Game.deduce = (message = "选一位收餐人，再选两条能排除另外两人的线索。") => {
    const s = Game.state;
    if (!Game.canSolve()) {
      const hint = !s.order ? "先回食店找掌柜接过食盒吧。" :
        s.assembled.length < 3 ? "打开线索簿继续检查食盒，拼好夹层里的字条，才能核对口味。" :
        "先跟我核对口信，再问清三人的口味和行李。万一送错，可就凉了。";
      talk("waiter","小满",hint);
      return;
    }
    const cards = Object.entries(Game.guests).map(([id,g]) =>
      `<button data-id="${id}" aria-pressed="${s.recipient===id}"><img src="${Game.image(id,"cast")}" alt="">${g.name}</button>`);
    const tags = facts.map(f => `<button data-fact="${f}" aria-pressed="${s.evidence.includes(f)}">${f}</button>`);
    panel("这盒馒头该给谁？",`<p>${message}</p><div class="suspects">${cards.join("")}</div>
      <div class="facts">${tags.join("")}</div>`,[choice("回看线索",Game.journal),choice("递出食盒",submit,true)]);
    for (const card of document.querySelectorAll("[data-id]")) {
      card.onclick = () => {
        s.recipient = card.dataset.id;
        Game.deduce();
      };
    }
    for (const tag of document.querySelectorAll("[data-fact]")) {
      tag.onclick = () => {
        const fact = tag.dataset.fact;
        if (s.evidence.includes(fact)) s.evidence = s.evidence.filter(item => item !== fact);
        else if (s.evidence.length < 2) s.evidence.push(fact);
        else return Game.deduce("已经选了两条。再点一次可以取消。");
        Game.deduce();
      };
    }
  };

  function submit() {
    const s = Game.state;
    if (!s.recipient || s.evidence.length !== 2) return Game.deduce("还需选定一位客人和两条依据。");
    const errors = {
      xu:"青布包？{{playerName}}，你看我只有一只书箱。再问问旁人吧。",
      chen:"这盒里没放姜？我可是特地嘱咐要多放姜的！"
    };
    if (errors[s.recipient]) {
      return talk(s.recipient,Game.guests[s.recipient].name,errors[s.recipient],{next:Game.journal});
    }
    if (!s.evidence.includes("青布包") || !s.evidence.includes("不加姜")) {
      return Game.deduce("再想想，哪两条能同时对上纸条和小满的口信？");
    }
    talk("liu","刘二郎",[
      "正是我的！青布包在这儿。两枚，没放姜……",
      "有劳你啦，{{playerName}}！丫头快来，馒头还热着！"
    ],{next:reunion,locked:true});
  }

  function reunion() {
    const ending = [
      [null,"雨过虹桥","一个小姑娘从茶棚后探出脑袋，踮起脚闻了闻。"],
      [null,"刘二郎的女儿","爹，你还记得我不吃姜呀！"],
      ["liu","刘二郎","跑船走得再远，爹也记得。趁热吃吧。"],
      [null,"雨过虹桥","她把另一枚塞回爹爹手里。河上又响起了船工的号子。"]
    ];
    function play(index) {
      if (index < ending.length) {
        talk(...ending[index],{locked:true,next:() => play(index + 1)});
        return;
      }
      const s = Game.state;
      if (!s.delivered) {
        s.coins += 20;
        s.delivered = true;
        Game.unlock("jobs");
      }
      Game.summary();
    }
    play(0);
  }

  Game.summary = () => {
    const s = Game.state;
    panel("第一关 · 雨落汴京",`
      <div class="receipt"><img src="${Game.image("open")}" alt="两枚羊肉馒头">
      <h3>送达成功</h3>收餐人　刘二郎<br>跑腿报酬　＋20 文　·　现有 ${s.coins} 文<br>
      汴京见闻录　${Game.chronicleProgress(" / ")}</div>`,[
        choice("继续逛逛",close,true),choice("翻阅见闻录",() => Game.collection()),choice("再来一局",Game.start)
      ]);
  };
})();
