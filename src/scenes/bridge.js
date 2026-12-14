(() => {
  const {talk,choice} = Game;
  const ready = () => Game.state.sorted.length === 6;
  Game.scenes.bridge = {
    name:"虹桥",ready,
    enter:() => Game.unlock("river"),
    goal:() => ready() ? "往右下桥，到茶棚问问「青」字" : "帮货郎阿福把果子分好",
    actors:[
      {name:"货郎阿福",sprite:"fu",x:52,y:76,active:() => !ready(),action() {
        if (ready()) return Game.reportFruit();
        talk("fu","货郎 · 阿福","哎哟！方才避雨，扁担一歪，鲜的干的滚了一地。你问谁在等馒头？帮我把这两筐货分清，我就告诉你。",[
          choice("帮他分果子",Game.sort,true)
        ]);
      }},
      {name:"听船工说话",x:69,y:41,action() {
        talk(null,"桥下的船工","“前头要过桥了！照看着桅杆！”<br>岸上的人跟着喊起来。船舱里一袋袋货物堆得老高，船工撑着长篙，一寸寸把船头拨正。",[
          choice("翻看「虹桥与汴河」",() => Game.collection("river"))
        ]);
      }}
    ]
  };
})();
