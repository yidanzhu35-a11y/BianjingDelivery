(() => {
  const {talk, choice, close} = Game;
  function tea() {
    const s = Game.state;
    if (!s.unlocked.includes("drink")) {
      s.coins -= 2;
      Game.unlock("drink");
    }
    talk("zhou","周娘子","慢些喝，小心烫。茶坊里消息最灵，有人来歇脚，有人来谈买卖。等天黑了，城里还有专程出来吃茶的呢。<br>已收录「宋代茶饮」。", [choice("再打听一下",ask),choice("谢过娘子",close)]);
  }
  function ask() {
    const s = Game.state;
    const reply = line => () => {
      s.across = true;
      talk("zhou","周娘子",line + " 桥对面还有一家茶棚。你去问问桥上卖果子的阿福，他刚从那头过来。",[
        choice("去找阿福",close,true),choice("再聊几句",ask)
      ]);
    };
    talk("zhou","茶摊 · 周娘子","鞋都湿透了吧？在我这棚下躲躲。提着这么香的一盒，找谁呀？",[
      choice("这里有人订了馒头吗？",reply("我这几桌客人方才都用过饭了。")),
      choice("给她看湿订单",reply("这纸上还能认出一个茶字。可虹桥两头都卖茶呀！")),
      choice("聊聊刚才的雨",reply("雨一来，等船的都跑到河那头去了。")),
      choice(s.unlocked.includes("drink") ? "再聊茶坊" : "买茶 · 2 文",tea)
    ]);
  }
  Game.scenes.market = {
    name:"街市", ready:() => Game.state.across,
    goal:() => Game.state.across ? "往右上虹桥，找卖果子的阿福" : "问问茶摊的周娘子",
    floor:x => Math.max(72,86-x*0.42),
    actors:[{name:"周娘子",sprite:"zhou",x:36,y:74,action:ask,active:() => !Game.state.across}]
  };
})();
