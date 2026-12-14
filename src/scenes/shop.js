(() => {
  const {talk, choice} = Game;
  function order() {
    const s = Game.state;
    if (s.assembled.length === 3) {
      talk("cook","食店掌柜","两枚羊肉馒头，没搁姜。快去虹桥边的茶摊打听打听！雨停了，人可就散了。");
      return;
    }
    talk("cook","食店掌柜",s.order ? "食盒里兴许还夹着纸条。你再翻翻？" :
      "姑娘，正找你呢！这盒羊肉馒头得趁热送到虹桥边。偏偏一阵急雨，连收餐人的名字都洇没了……",[
      choice(s.order ? "检查订单和食盒" : "接过食盒与湿订单", () => {
        s.order = true;
        Game.lunchbox();
      },true)
    ]);
  }
  Game.scenes.shop = {
    name:"食店",
    ready:() => Game.state.assembled.length === 3,
    goal() {
      if (this.ready()) return "往右去街市，找茶摊问路";
      if (Game.state.order) return "找掌柜继续检查食盒，拼好字条";
      return "找掌柜领取第一单";
    },
    actors:[
      {name:"食店掌柜",sprite:"cook",x:51,y:76,action:order,active:() => !Game.scenes.shop.ready()},
      {name:"看招牌",x:25,y:39,action() {
        Game.unlock("trade");
        talk(null,"橘记食店","招幌画着一枝金橘，和食盒上的图样正好相配。街头这么多铺子，远远望见这枝橘，便知道去哪儿取餐了。<br>已收录「宋代商业」。");
      }}
    ]
  };
})();
