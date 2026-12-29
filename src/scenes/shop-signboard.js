const SIGNBOARD_CONFIG = {
  left:20.2,
  top:40.5,
  width:5.5,
  height:16.5,
  chronicleEntryId:"trade",
  glowOpacity:.82,
  soundVolume:.12,
  triggerTiming:"onClose", // Use "onClick" to collect as soon as the panel opens.
  SIGNBOARD_IMG_PATH:"",
  SIGNBOARD_DEBUG_OUTLINE:false
};

(() => {
  const sign = {
    title:"包子铺",
    hours:"卯时开笼",
    prices:[
      ["鲜肉热包","二文"],["荠菜素包","一文"],["炊饼","一文"],["暖胃羹汤","二文"]
    ],
    details:["皮薄馅足，趁热下肚","坊间急需，亦可跑腿代送"],
    note:"牌面边角被蒸笼热气熏得温润发暗，左下角还蹭着一点干了的面粉印。算下来，兜里这 5 文钱刚好够买只热肉包配碗羹汤，还能余下一文。"
  };
  const dialog = document.querySelector("#game > dialog");
  let active;
  let audio;

  async function playWoodTap() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audio ??= new Audio();
      if (audio.state !== "running") await audio.resume();
    } catch {
      return;
    }
    const start = audio.currentTime;
    for (const [frequency,level,duration] of [[480,1,.13],[935,.32,.075],[1470,.10,.034]]) {
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      tone.frequency.value = frequency;
      envelope.gain.setValueAtTime(.0001,start);
      envelope.gain.linearRampToValueAtTime(level * SIGNBOARD_CONFIG.soundVolume,start + .003);
      envelope.gain.exponentialRampToValueAtTime(.0001,start + duration);
      tone.connect(envelope).connect(audio.destination);
      tone.start(start);
      tone.stop(start + duration);
    }
  }

  function copy() {
    return `<span class="shop-signboard-copy">
      <strong>${sign.title}</strong>
      <b>${sign.hours}</b>
      <span class="shop-signboard-prices">${sign.prices.map(([item,price]) =>
        `<span><span>${item}</span><span>${price}</span></span>`).join("")}</span>
      <small>${sign.details.join("<br>")}</small>
    </span>`;
  }

  function backgroundOffset(position,space) {
    return position.endsWith("%") ? space * parseFloat(position) / 100 : parseFloat(position) || 0;
  }

  Game.openShopSignboard = () => {
    if (!active || dialog.open) return;
    const {board} = active;
    const unlock = () => Game.unlockChronicle(SIGNBOARD_CONFIG.chronicleEntryId,board);
    Game.panel("食店招牌",`<div class="shop-signboard-reading">${copy()}<p class="shop-signboard-note"></p></div>
      <section class="shop-menu">
        <h3>今日宋食 · 点菜看典故</h3>
        <div class="shop-menu-list">${SHOP_MENU_DISHES.map(dish =>
          `<button data-dish="${dish.id}" aria-pressed="false" aria-controls="dish-story">
            <strong>${dish.title}</strong><small>${dish.tag}</small>
          </button>`).join("")}</div>
        <button class="night-dish" aria-pressed="false" aria-controls="dish-story"><s>鳝鱼包子</s>　十五文 · 夜市限定</button>
        <div id="dish-story" aria-live="polite" hidden></div>
      </section>`,
      [Game.choice("合上",Game.close,true)],{
        style:"shop-signboard-dialog shop-paper",
        onClose:SIGNBOARD_CONFIG.triggerTiming === "onClose" ? unlock : undefined
      });
    dialog.querySelector(".shop-signboard-note").textContent = Game.formatDialogueText(sign.note);
    const story = dialog.querySelector("#dish-story");
    const buttons = dialog.querySelectorAll(".shop-menu button");
    for (const button of buttons) {
      button.onclick = () => {
        for (const other of buttons) other.setAttribute("aria-pressed",String(other === button));
        const dish = SHOP_MENU_DISHES.find(entry => entry.id === button.dataset.dish);
        story.hidden = false;
        if (dish) {
          showDish(story,dish);
          Game.collectFood(dish.id);
        } else {
          const nightDish = NIGHT_MARKET_BAOZI;
          Game.collectFood(nightDish.id);
          story.innerHTML = `<div class="night-story"><strong>“今儿未出笼，等晚间往州桥夜市碰碰运气吧！”</strong>
            <p>${nightDish.story[0]}</p>
            <small>出处：${nightDish.source}</small></div>`;
        }
        story.scrollIntoView({block:dish?.card ? "start" : "nearest"});
      };
    }
    void playWoodTap();
    if (SIGNBOARD_CONFIG.triggerTiming === "onClick") unlock();
  };

  function showDish(story,dish) {
    if (dish.card) {
      const {card,tagline,source} = dish;
      story.innerHTML = `<div class="mantou-story">
        <button type="button" class="dish-picture knowledge-image" aria-haspopup="dialog"${card.aspectRatio ? ` style="aspect-ratio:${card.aspectRatio}"` : ""}${card.zoomBadge ? ` data-zoom-badge="${card.zoomBadge}"` : ""}><img src="${card.image}" alt="${card.alt}" decoding="async"></button>
        <strong>${tagline}</strong>
        ${dish.story.map(text => `<p class="chronicle-history">${text}</p>`).join("")}
        <div class="chronicle-meta">
          <small class="chronicle-reference"><b>史料出处：</b>${source}</small>
          <small class="chronicle-credit"><b>插画来源：</b>${card.imageCredit}</small>
        </div>
      </div>`;
      Game.attachKnowledgeImage(story.querySelector(".knowledge-image"));
      return;
    }
    story.innerHTML = `<div class="dish-picture"><b aria-hidden="true">${dish.title}</b></div>
      <div><strong>${dish.tagline}</strong><p>${dish.story}</p>
        <details><summary>古籍出处</summary>${dish.source}</details>
      </div>`;
    const frame = story.querySelector(".dish-picture");
    const art = new Image();
    art.alt = dish.title;
    art.decoding = "async";
    // 尚未配图的位置使用透明小图，替换同名文件即可启用插画。
    art.onload = () => {
      if (art.naturalWidth > 1) frame.replaceChildren(art);
    };
    art.src = dish.image;
    story.querySelector("details").ontoggle = event => {
      if (event.target.open) event.target.scrollIntoView({block:"nearest"});
    };
  }

  Game.mountShopSignboard = (world,background) => {
    const plane = document.createElement("div");
    plane.className = "shop-signboard-plane";
    plane.hidden = true;
    const board = document.createElement("button");
    board.type = "button";
    board.className = "shop-signboard";
    board.setAttribute("aria-label","查看包子铺招牌");
    board.toggleAttribute("data-debug",SIGNBOARD_CONFIG.SIGNBOARD_DEBUG_OUTLINE);
    for (const key of ["left","top","width","height"]) board.style[key] = SIGNBOARD_CONFIG[key] + "%";
    board.style.setProperty("--signboard-glow",SIGNBOARD_CONFIG.glowOpacity);
    board.innerHTML = `<span class="shop-signboard-hanger" aria-hidden="true"></span>
      <span class="shop-signboard-glow" aria-hidden="true"></span>
      <span class="shop-signboard-face">${copy()}</span>
      <i class="shop-signboard-spark" aria-hidden="true"></i><i class="shop-signboard-spark" aria-hidden="true"></i>`;
    if (SIGNBOARD_CONFIG.SIGNBOARD_IMG_PATH) {
      const art = new Image();
      art.alt = "";
      art.className = "shop-signboard-art";
      art.onload = () => board.setAttribute("data-image","");
      board.append(art);
      art.src = SIGNBOARD_CONFIG.SIGNBOARD_IMG_PATH;
    }
    board.onclick = Game.openShopSignboard;
    plane.append(board);

    const image = new Image();
    function align() {
      if (!image.naturalWidth) return;
      const {width,height} = world.getBoundingClientRect();
      if (!width || !height) return;
      const style = getComputedStyle(world);
      const fit = style.backgroundSize === "contain" ? Math.min : Math.max;
      const factor = fit(width / image.naturalWidth,height / image.naturalHeight);
      const imageWidth = image.naturalWidth * factor;
      const imageHeight = image.naturalHeight * factor;
      plane.style.width = imageWidth + "px";
      plane.style.height = imageHeight + "px";
      plane.style.left = backgroundOffset(style.backgroundPositionX,width - imageWidth) + "px";
      plane.style.top = backgroundOffset(style.backgroundPositionY,height - imageHeight) + "px";
      plane.hidden = false;
    }
    const observer = new ResizeObserver(align);
    observer.observe(world);
    image.onload = align;
    image.src = background;
    active = {plane,board};
    return () => {
      observer.disconnect();
      image.onload = null;
      plane.remove();
      active = undefined;
    };
  };

  Game.attachShopSignboard = ({el}) => {
    // Keep the original interaction point for E and mount the actual button below the figures.
    el.hidden = true;
    const {plane,board} = active;
    document.querySelector("#actors").prepend(plane);
    let collected;
    function update() {
      const unlocked = Game.state.unlocked.includes(SIGNBOARD_CONFIG.chronicleEntryId);
      if (collected === unlocked) return;
      collected = unlocked;
      board.toggleAttribute("data-collected",collected);
    }
    update();
    return {update};
  };
})();
