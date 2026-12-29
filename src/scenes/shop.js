(() => {
  const {talk} = Game;
  function order() {
    const s = Game.state;
    if (s.assembled.length === 3) {
      talk("cook","食店掌柜","两枚羊肉馒头，没搁姜。快去虹桥边的茶摊打听打听！雨停了，人可就散了。");
      return;
    }
    const lines = s.order ? ["{{playerName}}，食盒里兴许还夹着纸条。你再翻翻？"] : [
      "{{playerName}}，正找你呢！这盒羊肉馒头得趁热送到虹桥边。",
      "偏偏一阵急雨，连收餐人的名字都洇没了……"
    ];
    talk("cook","食店掌柜",lines,{next() {
      s.order = true;
      Game.lunchbox();
    }});
  }
  Game.scenes.shop = {
    name:"食店",
    mountAmbient:Game.mountShopSignboard,
    ready:() => Game.state.assembled.length === 3,
    goal() {
      if (this.ready()) return "往右去街市，找茶摊问路";
      if (Game.state.order) return "找掌柜继续检查食盒，拼好字条";
      return "找掌柜领取第一单";
    },
    actors:[
      {name:"食店掌柜",sprite:"cook",x:51,y:81.5,action:order,active:() => !Game.scenes.shop.ready()},
      {name:"看招牌",x:25,y:39,action:Game.openShopSignboard,attachBehavior:Game.attachShopSignboard},
      {name:"查看蒸笼",x:58,y:54,action:Game.openShopSteamer,attachBehavior:Game.attachShopSteamer}
    ]
  };
})();
