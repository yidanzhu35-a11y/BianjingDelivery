(() => {
  const dish = SHOP_MENU_DISHES.find(entry => entry.id === "mutton_mantou");
  const dialog = document.querySelector("#game > dialog");
  const lines = [
    ["我","掌柜的，这馒头里头，怎么还包着肉呀？"],
    ["掌柜","这可是咱们店里的招牌，羊肉小馒头！"],
    ["掌柜","面皮松软，肉馅鲜香，刚出笼的时候最好吃。"],
    ["我","难怪隔着老远，就闻见香味了……"]
  ];

  Game.attachShopSteamer = ({el,action}) => {
    // 与招牌共用背景对齐平面，保留场景里的 E 键交互点。
    el.hidden = true;
    const button = document.createElement("button");
    button.className = "shop-steamer";
    button.setAttribute("aria-label","查看蒸笼");
    button.innerHTML = "<span>查看蒸笼</span>";
    button.onclick = action;
    document.querySelector(".shop-signboard-plane").append(button);
    for (const src of [dish.image,dish.brokenImage]) {
      const preload = new Image();
      preload.decoding = "async";
      preload.src = src;
    }
  };

  function knowledgeCard() {
    const {card,title,id} = dish;
    function collect() {
      Game.close();
      Game.collectFood(id);
    }
    Game.panel("汴京食谱",`
      <article tabindex="0" aria-labelledby="chronicle-entry-title">
        <h3 id="chronicle-entry-title">${title}</h3>
        <button type="button" class="knowledge-image" aria-haspopup="dialog"><img src="${card.image}" decoding="async" alt="${card.alt}"></button>
        <p class="chronicle-history">${card.body}</p>
        <div class="chronicle-meta">
          <small class="chronicle-reference"><b>史料参照：</b>${card.source}</small>
          <small class="chronicle-credit"><b>古画插图 · 馆藏出处：</b>${card.imageCredit}</small>
        </div>
      </article>`,[Game.choice(Game.unlockedFoods.has(id) ? "合上" : "收入汴京食谱",collect,true)],
      {style:"shop-paper chronicle shop-food-card"});
    Game.attachKnowledgeImage(dialog.querySelector(".knowledge-image"));
  }

  Game.openShopSteamer = () => {
    if (dialog.open) return;
    let lineIndex = -1;
    const revisit = Game.unlockedFoods.has(dish.id);
    Game.panel("试吃 · 羊肉小馒头",`
      <button class="mantou-picture" aria-label="掰开一枚羊肉小馒头">
        <img src="${dish.image}" decoding="async" draggable="false" alt="蒸笼里的羊肉小馒头">
        <img src="${dish.brokenImage}" decoding="async" draggable="false" alt="" class="mantou-filling">
        <i></i><i></i><i></i>
      </button>
      <div aria-live="polite">
        <p class="mantou-tip">点击或左右轻拖，掰开一枚看看</p>
        <p class="mantou-line" hidden><b></b><span></span></p>
      </div>`,[Game.choice("合上",Game.close),Game.choice("查看知识卡",advance,true)],
      {style:"shop-paper shop-tasting"});

    const picture = dialog.querySelector(".mantou-picture");
    const next = dialog.querySelector(".actions .primary");
    const line = dialog.querySelector(".mantou-line");
    next.hidden = !revisit;

    function advance() {
      if (lineIndex < 0 || lineIndex === lines.length - 1) return knowledgeCard();
      lineIndex++;
      renderLine();
    }

    function renderLine() {
      const [speaker,text] = lines[lineIndex];
      line.hidden = false;
      line.querySelector("b").textContent = speaker + "：";
      line.querySelector("span").textContent = text;
      next.textContent = lineIndex === lines.length - 1 ? "查看知识卡" : "继续";
    }

    function split() {
      if (lineIndex >= 0) return;
      Game.playWoodClick("stamp");
      Game.collectFood(dish.id);
      picture.classList.add("is-broken");
      picture.setAttribute("aria-label","掰开后露出羊肉馅的小馒头");
      picture.setAttribute("aria-disabled","true");
      picture.tabIndex = -1;
      dialog.querySelector(".mantou-tip").textContent = "已掰开 · 原来宋朝的“馒头”里有肉馅！";
      lineIndex = 0;
      renderLine();
      next.hidden = false;
      next.focus({preventScroll:true});
      line.scrollIntoView({block:"nearest"});
    }

    let startX;
    picture.onpointerdown = event => {
      if (lineIndex >= 0 || !event.isPrimary || event.button !== 0) return;
      picture.setPointerCapture(event.pointerId);
      startX = event.clientX;
    };
    picture.onpointermove = event => {
      if (picture.hasPointerCapture(event.pointerId) && Math.abs(event.clientX - startX) >= 26) split();
    };
    picture.onclick = split;
  };
})();
