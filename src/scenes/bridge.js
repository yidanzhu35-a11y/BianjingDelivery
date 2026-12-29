(() => {
  const {talk} = Game;
  const riverChronicle = {entryId:"river",triggerTiming:"onClose"};
  const ready = () => Game.state.packing.completed;
  Game.reportFruit = () => {
    function collectFruit() {
      if (!Game.state.packing.completed) return;
      const actor = document.querySelector('[data-actor="fu"]');
      Game.unlockChronicle("fruit",actor?.querySelector(".npc-overhead > span") ?? actor);
    }
    talk("fu","货郎 · 阿福","多亏你啦，{{playerName}}！对岸茶棚，确实有人等着收馒头。我只听清了一个「青」字。",{
      onClose:collectFruit,
      next() {
        talk("fu","货郎 · 阿福","青衣裳？青头巾？问问那里的伙计小满准没错。",{onClose:collectFruit});
      }
    });
  };

  Game.scenes.bridge = {
    name:"虹桥",ready,
    mountAmbient:Game.mountHongqiaoAmbient,
    goal:() => ready() ? "往右下桥，到茶棚问问「青」字" : "帮阿福照食单分果子",
    actors:[
      {name:"货郎阿福",sprite:"fu",x:52,y:83,active:() => !ready(),action() {
        if (ready()) return talk("fu","货郎 · 阿福","你问对岸茶棚那位？我只听清了一个「青」字。",{
          replies:[
            Game.choice("再听口信",Game.reportFruit),
            Game.choice(Game.state.fruitOrder ? "接着分果子" : "换张食单",Game.fruitGame)
          ]
        });
        talk("fu","货郎 · 阿福",Game.state.fruitOrder ?
          "方才配好的都留着呢。咱们接着分！" : [
          "哎哟，避雨时扁担一歪，两家的果子混在一起了！",
          "周娘子要蒸梨枣，船家要带耐放的干果和蜜煎。你帮我分好，我告诉你谁在等馒头。"
        ],{next:Game.fruitGame});
      }},
      {name:"听船工说话",x:69,y:41,attachBehavior:Game.attachHongqiaoListening,action() {
        const label = document.querySelector(".hongqiao-listening > span");
        const unlock = () => Game.unlockChronicle(riverChronicle.entryId,label);
        talk("spot","桥下的船工","前头要过桥了！照看着桅杆！",{next() {
          talk("front","我","船舱里的货物堆得老高，船工撑着长篙，一寸寸把船头拨正了。",{
            onClose:riverChronicle.triggerTiming === "onClose" ? unlock : undefined
          });
        }});
        if (riverChronicle.triggerTiming === "onClick") unlock();
      }}
    ]
  };
})();
