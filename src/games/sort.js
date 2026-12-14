(() => {
  const {choice,close,talk,image,panel} = Game;
  const fruit = [
    ["peach","水蜜桃",0],["date","干枣",1],["pear","黄梨",0],
    ["date","干枣",1],["peach","水蜜桃",0],["pear","黄梨",0]
  ];
  Game.reportFruit = () => talk("fu","货郎 · 阿福","多亏你啦！对岸茶棚，确实有人等着收馒头。我只听清了一个“青”字。青衣裳？青头巾？问问那里的伙计小满准没错。<br>已收录「宋代果品」。",[
    choice("记下「青」字",close,true)
  ]);

  Game.sort = (selected = "", message = "把果子拖进竹筐，或先点果子，再点筐。") => {
    const sorted = Game.state.sorted;
    const items = fruit.map(([asset,name],i) => sorted.includes(i) ? '<span>✓</span>' :
      `<button data-piece="${i}" class="${selected === String(i) ? "selected" : ""}"><img src="${image(asset)}" alt="">${name}</button>`);
    const baskets = ["鲜果","干果"].map((label,i) => {
      const count = sorted.filter(key => fruit[key][2] === i).length;
      return `<button data-target="${i}"><img src="${image("basket")}" alt="">${label}　${count}</button>`;
    });
    panel("帮阿福分果子",`<p>${message}　${sorted.length} / 6</p>
      <div class="fruit">${items.join("")}</div><div class="baskets">${baskets.join("")}</div>`);
    function drop(key,target) {
      if (key === "") return Game.sort("","先选一份果子。");
      const index = Number(key);
      if (fruit[index][2] !== Number(target)) return Game.sort(key,"阿福摇摇头，看看果皮，晒干的要另放。");
      if (!sorted.includes(index)) sorted.push(index);
      if (sorted.length < fruit.length) return Game.sort();
      Game.unlock("fruit");
      Game.reportFruit();
    }
    Game.bindDrop(".baskets button",drop);
    for (const piece of document.querySelectorAll("[data-piece]")) {
      piece.onclick = () => Game.sort(piece.dataset.piece);
    }
    for (const basket of document.querySelectorAll("[data-target]")) {
      basket.onclick = () => drop(selected,basket.dataset.target);
    }
  };
})();
