const TEAPOT_HOTSPOT_CONFIG = {
  left:13.6976,
  top:44.7473,
  width:4.5659,
  height:6.8484,
  hitSlop:.5,
  chronicleEntryId:"drink",
  hopIntervalMs:[3500,4500],
  glowOpacity:.82,
  triggerTiming:"onClose", // Use "onClick" to collect as soon as the panel opens.
  TEAPOT_SPRITE_PATH:"",
  TEAPOT_DEBUG_OUTLINE:false
};

(() => {
  const config = TEAPOT_HOTSPOT_CONFIG;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = document.querySelector("#game > dialog");
  const duration = 680;
  const price = 2;
  const crop = {width:488,height:412};
  // Keep the outer silhouette still so the painted kettle cannot appear twice.
  const silhouette = `M113 209 Q86 182 64 177 Q52 171 55 185 Q68 220 95 245
    C69 285 69 321 102 346 C134 364 199 358 257 355
    L271 343 Q281 332 282 353 L293 346 Q295 320 313 311 Q323 313 318 340
    C361 345 392 320 392 290 Q393 253 373 229 Q390 205 413 185
    Q405 169 388 183 L353 210 Q342 196 326 188 Q298 163 243 157
    Q242 150 249 146 Q251 127 235 125 Q214 123 212 138 Q212 150 223 155
    Q159 159 133 181 L122 199Z
    M116 204 C78 95 133 23 217 16 C300 2 391 65 325 193 L310 181
    C368 67 292 30 220 36 C148 40 105 109 133 194Z`;
  const observation = "炉上铁壶咕嘟作响，白汽氤氲着清苦茶香。汴京人离不得这一口热茶，连路畔茶摊也是从早忙到晚。";
  let active;

  function backgroundOffset(position,space) {
    return position.endsWith("%") ? space * parseFloat(position) / 100 : parseFloat(position) || 0;
  }

  function sampleInterval() {
    const [min,max] = config.hopIntervalMs;
    return min + Math.random() * (max - min);
  }

  Game.openMarketTeapot = () => {
    if (!active || dialog.open) return;
    const {kettle} = active;
    const run = Game.state;
    const unlock = () => Game.unlockChronicle(config.chronicleEntryId,kettle);
    const choices = [Game.choice("合上",Game.close,true)];
    if (run.marketTeaPaid || run.coins >= price) {
      choices.push(Game.choice(run.marketTeaPaid ? "再饮一盏" : "买一盏 · 2 文",() => {
        if (!run.marketTeaPaid) {
          run.coins -= price;
          run.marketTeaPaid = true;
          Game.refresh();
        }
        Game.talk("zhou","周娘子",[
          "慢些喝，小心烫。茶坊里消息最灵，有人来歇脚，有人来谈买卖。",
          "等天黑了，城里还有专程出来吃茶的呢。"
        ]);
        if (config.triggerTiming === "onClose") unlock();
      }));
    }
    Game.panel("灶上热茶",'<p class="market-teapot-reading"></p>',choices,{
      style:"market-teapot-dialog",
      onClose:config.triggerTiming === "onClose" ? unlock : undefined
    });
    dialog.querySelector(".market-teapot-reading").textContent = Game.formatDialogueText(observation);
    if (config.triggerTiming === "onClick") unlock();
  };

  Game.mountMarketTeapot = (world,background) => {
    const plane = document.createElement("div");
    plane.className = "market-teapot-plane";
    plane.hidden = true;
    const button = document.createElement("button");
    button.className = "market-teapot";
    button.type = "button";
    button.setAttribute("aria-label","查看茶壶");
    button.toggleAttribute("data-debug",config.TEAPOT_DEBUG_OUTLINE);
    const {left,top,width,height,hitSlop} = config;
    Object.assign(button.style,{
      left:left - hitSlop + "%",
      top:top - hitSlop + "%",
      width:width + 2 * hitSlop + "%",
      height:height + 2 * hitSlop + "%"
    });
    button.style.setProperty("--teapot-glow",config.glowOpacity);
    button.innerHTML = `<span class="market-teapot-kettle" aria-hidden="true">
      <span class="market-teapot-glow"></span>
      <svg class="market-teapot-mask" viewBox="0 0 ${crop.width} ${crop.height}" preserveAspectRatio="none">
        <defs><clipPath id="market-teapot-outline"><path d="${silhouette}" clip-rule="evenodd"/></clipPath></defs>
        <g clip-path="url(#market-teapot-outline)"><g class="market-teapot-hop"><image/></g></g>
      </svg>
      <span class="market-teapot-burst">
        <i class="market-teapot-vapor"></i>
        <i class="market-teapot-spark"></i><i class="market-teapot-spark"></i><i class="market-teapot-spark"></i>
      </span>
    </span>`;
    const kettle = button.querySelector(".market-teapot-kettle");
    kettle.style.inset = `${hitSlop / (height + 2 * hitSlop) * 100}% ${hitSlop / (width + 2 * hitSlop) * 100}%`;
    const texture = button.querySelector("image");
    function setTexture(url,x,y,w,h) {
      for (const [key,value] of Object.entries({href:url,x,y,width:w,height:h})) texture.setAttribute(key,value);
    }
    setTexture(background,-left / width * crop.width,-top / height * crop.height,
      100 / width * crop.width,100 / height * crop.height);
    if (config.TEAPOT_SPRITE_PATH) {
      const sprite = new Image();
      sprite.onload = () => setTexture(config.TEAPOT_SPRITE_PATH,0,0,crop.width,crop.height);
      sprite.src = config.TEAPOT_SPRITE_PATH;
    }
    button.onclick = Game.openMarketTeapot;
    plane.append(button);

    const image = new Image();
    function align() {
      const {width,height} = world.getBoundingClientRect();
      if (!width || !height || !image.naturalWidth) return;
      const style = getComputedStyle(world);
      const fit = style.backgroundSize === "contain" ? Math.min : Math.max;
      const factor = fit(width / image.naturalWidth,height / image.naturalHeight);
      const imageWidth = image.naturalWidth * factor;
      const imageHeight = image.naturalHeight * factor;
      const px = value => value + "px";
      Object.assign(plane.style,{
        width:px(imageWidth),
        height:px(imageHeight),
        left:px(backgroundOffset(style.backgroundPositionX,width - imageWidth)),
        top:px(backgroundOffset(style.backgroundPositionY,height - imageHeight))
      });
      plane.hidden = false;
    }
    const observer = new ResizeObserver(align);
    observer.observe(world);
    image.onload = align;
    image.src = background;
    active = {plane,button,kettle};
    return () => {
      image.onload = null;
      observer.disconnect();
      plane.remove();
      active = undefined;
    };
  };

  Game.attachMarketTeapot = ({el}) => {
    el.hidden = true;
    const {plane,button} = active;
    document.querySelector("#actors").prepend(plane);
    let next;
    let ends = 0;
    let collected;
    function stop() {
      ends = 0;
      button.removeAttribute("data-boiling");
    }
    function update(time,_playerX,_playerY,blocked) {
      const unlocked = Game.state.unlocked.includes(config.chronicleEntryId);
      if (collected !== unlocked) {
        collected = unlocked;
        button.toggleAttribute("data-collected",unlocked);
      }
      if (unlocked || blocked || plane.hidden || motion.matches) {
        next = undefined;
        if (ends) stop();
        return;
      }
      if (ends && time >= ends) stop();
      next ??= time + sampleInterval();
      if (time >= next) {
        button.setAttribute("data-boiling","");
        ends = time + duration;
        next = time + sampleInterval();
      }
    }
    update(performance.now());
    return {update};
  };
})();
