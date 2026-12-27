(() => {
  const {talk,choice} = Game;
  const {actors:npcConfig,groundFarY,groundNearY,dock} = TEASHED_SCENE_CONFIG;
  const dockChronicle = {entryId:"jobs",triggerTiming:"onClose"};
  Game.guests = {
    xu:{name:"许生",role:"书生",taste:"不加姜",item:"青衫、书箱",
      food:"羊肉馒头。还得劳烦叮嘱一声，千万别放姜。我一闻那味儿，文章都背不出了。",
      carry:"青？想必说的是我这件新裁的青衫。包袱倒没有，背上是赶考的书箱。"},
    chen:{name:"陈客商",role:"布商",taste:"多加姜",item:"青布包",
      food:"我订了羊肉馒头。赶了一夜的路，特地要他们多搁些姜，好暖暖身子。",
      carry:"这青布包里都是新到的料子。你瞧，包袱上的花纹还是我自个儿挑的。"},
    liu:{name:"刘二郎",role:"船工",taste:"不加姜",item:"青布包",
      food:"要的是羊肉馒头，托人带话，半点姜都不要放。掌柜可记下了？",
      carry:"这只青布包？是我出船时带的。湿了两角，里头的东西倒还干爽。"}
  };
  function question(id, key) {
    const guest = Game.guests[id];
    const notes = Game.state.witnesses[id] ??= {};
    if (key && !notes[key]) {
      notes[key] = true;
      Game.newNote(id + "-" + key);
    }
    const questions = {
      food:"您订的什么馅儿？口味可有讲究？",
      carry:"您随身带了什么行李？"
    };
    const replies = Object.entries(questions)
      .filter(([topic]) => !key || !notes[topic])
      .map(([topic,line]) => choice(line, () => question(id,topic)));
    talk(id,guest.role + " · " + guest.name,
      key ? guest[key] : "你是来送羊肉馒头的？我正等着呢！",{replies});
  }
  Game.scenes.tea = {
    name:"对岸茶棚",
    groundFarY,
    groundNearY,
    mountAmbient:Game.mountTeashedAmbient,
    updateAmbient:Game.updateTeashedAmbient,
    goal() {
      if (!Game.state.mark) return "找伙计小满打听收餐人";
      if (Game.canSolve()) return "打开线索簿，选人交付";
      const count = Object.keys(Game.guests).filter(Game.interviewed).length;
      if (count === 3) return Game.state.order ? "在线索簿继续检查食盒，拼好字条" : "回食店找掌柜接单";
      return "问清三人的口味与随身物品　" + count + "/3";
    },
    actors:[
      {name:"伙计小满",sprite:"waiter",...npcConfig.waiter.placement,
        attachBehavior:Game.attachTeashedNpc,active:() => !Game.state.mark,action() {
        if (!Game.state.mark) Game.newNote("waiter");
        Game.state.mark = true;
        talk("waiter","茶棚伙计 · 小满",["送馒头？这三位都说自己订了。捎口信的人说，要认准一只青布包。","{{playerName}}，劳烦你再问问他们各自的口味。"]);
      }},
      ...Object.entries(Game.guests).map(([id,g]) => ({
        name:g.name,sprite:id,...npcConfig[id].placement,attachBehavior:Game.attachTeashedNpc,
        active:() => Game.state.mark && !Game.interviewed(id),
        action:() => question(id)
      })),
      {name:"旁听码头闲谈",...dock.listeningPoint,attachBehavior:Game.attachTeashedListening,action() {
        const label = document.querySelector(".teashed-listening > span");
        const unlock = () => Game.unlockChronicle(dockChronicle.entryId,label);
        talk("spot","码头闲谈",["“船一靠岸，我就得把这几匹绢扛到车上。”","“那可得快些，车夫还要赶进城，布铺里的人都等着呢。”"],{
          onClose:dockChronicle.triggerTiming === "onClose" ? unlock : undefined
        });
        if (dockChronicle.triggerTiming === "onClick") unlock();
      }}
    ]
  };
})();
