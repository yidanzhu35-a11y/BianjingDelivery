(() => {
  const {talk} = Game;
  const riverChronicle = {entryId:"river",triggerTiming:"onClose"};
  const ready = () => Game.state.unlocked.includes("fruit");
  Game.scenes.bridge = {
    name:"虹桥",ready,
    mountAmbient:Game.mountHongqiaoAmbient,
    goal:() => ready() ? "往右下桥，到茶棚问问「青」字" : "帮货郎阿福装满两筐果子",
    actors:[
      {name:"货郎阿福",sprite:"fu",x:52,y:83,active:() => !ready(),action() {
        if (ready()) return Game.reportFruit();
        talk("fu","货郎 · 阿福",Game.state.packing.moves.length ?
          "还差几样就装好了，劳烦你再搭把手！" : [
          "哎哟！方才避雨，扁担一歪，果子都滚出来了。",
          "你问谁在等馒头？帮我把这两筐装满，我就告诉你。",
          "桃儿、梨儿、枣包，混着放就成！"
        ],{next:Game.sort});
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
