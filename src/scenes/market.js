(() => {
  const {talk, choice, close} = Game;
  function tea() {
    const s = Game.state;
    function drink() {
      if (!s.unlocked.includes("drink")) {
        s.coins -= 2;
        Game.unlock("drink");
      }
      talk("zhou","周娘子",[
        "慢些喝，小心烫。茶坊里消息最灵，有人来歇脚，有人来谈买卖。",
        "等天黑了，城里还有专程出来吃茶的呢。"
      ]);
    }
    if (s.unlocked.includes("drink")) return drink();
    Game.panel("周家茶摊", "热茶一盏　2 文　·　现有 " + s.coins + " 文", [
      choice("取消",close),choice("买一盏",drink,true)
    ]);
  }
  function ask() {
    talk("zhou","周娘子","鞋都湿透了吧？提着这么香的一盒，找谁呀？",{next() {
      const greeting = hasDialogueNameGlyphs(Game.state.playerName) ? "娘子，我名{{playerName}}。" : "娘子，打听个人。";
      talk("front","我",greeting + "这儿可有人订了羊肉馒头？单子上只看得清虹桥和茶字了。",{next() {
        if (!Game.state.across) Game.newNote("zhou");
        Game.state.across = true;
        talk("zhou","周娘子",[
          "我这几桌都用过饭了。桥对面还有一家茶棚呢！",
          "{{playerName}}，你去问问桥上卖果子的阿福，他刚从那头过来。"
        ]);
      }});
    }});
  }
  Game.scenes.market = {
    name:"街市",
    mountAmbient:Game.mountMarketAmbient,
    goal:() => Game.state.across ? "往右上虹桥，找卖果子的阿福" : "问问茶摊的周娘子",
    actors:[
      {name:"周娘子",sprite:"zhou",x:36,y:82,action:ask,active:() => !Game.state.across},
      {name:"茶摊 · 热茶",x:16,y:56,action:tea}
    ]
  };
})();
