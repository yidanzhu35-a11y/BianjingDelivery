const PLAYER_IDLE_CONFIG = {
  breathPeriodMs:3200,
  breathScaleY:1.016,
  breathScaleX:.996,
  idleTriggerDelayMs:[5000,8000],
  idleActionIntervalMs:[8000,14000],
  sweatOriginX:"53%",
  sweatOriginY:"12%",
  bubbleDurationMs:2400,
  bubbleProbability:{WIPE_SWEAT:.5,REST_STRETCH:.4,LOOK_AROUND:.3},
  lines:{
    WIPE_SWEAT:["哎……汴京这几条街，走得身上热。","走了好几条街，歇歇吧。"],
    REST_STRETCH:["歇歇再走下一程。","还好食盒稳当，里面没打湿。","河边风来，正好歇脚。"],
    LOOK_AROUND:["这一路来往的人可多呀。","汴京街头，处处好景。"]
  },
  // A path string or an array of frame paths. Missing files use the CSS motion.
  actionSprites:{wipeSweat:null,rest:null,lookAround:null},
  wipeSweatFrames:null,
  restFrames:null,
  PLAYER_IDLE_DEBUG:false
};

(() => {
  const config = PLAYER_IDLE_CONFIG;
  const actions = {
    WIPE_SWEAT:{duration:1400,frames:() => config.wipeSweatFrames ?? config.actionSprites.wipeSweat},
    REST_STRETCH:{duration:1800,frames:() => config.restFrames ?? config.actionSprites.rest},
    LOOK_AROUND:{duration:1800,frames:() => config.actionSprites.lookAround}
  };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const randomDelay = ([min,max]) => min + Math.random() * (max - min);
  const choose = items => items[Math.floor(Math.random() * items.length)];

  function loadFrames(option) {
    const paths = typeof option === "string" ? [option] : option;
    if (!Array.isArray(paths) || !paths.length) return Promise.resolve(null);
    return Promise.all(paths.map(src => new Promise(resolve => {
      if (typeof src !== "string" || !src) { resolve(null); return; }
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth ? image.src : null);
      image.onerror = () => resolve(null);
      image.src = src;
    }))).then(frames => frames.every(Boolean) ? frames : null);
  }

  Game.attachPlayerIdle = player => {
    const visual = player.querySelector(".player-visual");
    const sweat = document.createElement("i");
    sweat.className = "player-idle-sweat";
    sweat.setAttribute("aria-hidden","true");
    visual.append(sweat);
    const debugMark = document.createElement("i");
    debugMark.className = "player-idle-debug-point";
    debugMark.setAttribute("aria-hidden","true");
    visual.append(debugMark);
    const thought = document.createElement("small");
    thought.className = "player-idle-thought";
    thought.setAttribute("aria-hidden","true");
    thought.dataset.rvIgnore = "";
    player.append(thought);
    const sprite = document.createElement("img");
    sprite.className = "player-action-image";
    sprite.alt = "";
    sprite.draggable = false;
    sprite.setAttribute("aria-hidden","true");

    player.style.setProperty("--player-breath-period",config.breathPeriodMs + "ms");
    player.style.setProperty("--player-breath-y",config.breathScaleY);
    player.style.setProperty("--player-breath-x",config.breathScaleX);
    player.style.setProperty("--player-sweat-x",config.sweatOriginX);
    player.style.setProperty("--player-sweat-y",config.sweatOriginY);
    let debug = config.PLAYER_IDLE_DEBUG;
    player.toggleAttribute("data-idle-debug",debug);

    const sprites = new Map();
    for (const [action,settings] of Object.entries(actions)) {
      loadFrames(settings.frames()).then(frames => {
        if (frames) sprites.set(action,frames);
      });
    }

    let nextActionAt;
    let action;
    let started;
    let lastAction;
    let bubbleUntil;

    function bubbleBlocked() {
      return Boolean(document.querySelector("#actors .npc-bark[data-kind], #actors .npc[data-npc-state='INTERACTING'], #actors .npc[data-npc-near]"));
    }

    function hideThought(immediate = false) {
      if (bubbleUntil === undefined && !immediate) return;
      bubbleUntil = undefined;
      thought.removeAttribute("data-visible");
      if (immediate) thought.textContent = "";
    }

    function showThought(line,time) {
      thought.textContent = Game.formatDialogueText(line);
      thought.style.removeProperty("--thought-shift");
      thought.setAttribute("data-visible","");
      const bounds = document.querySelector("#world").getBoundingClientRect();
      const box = thought.getBoundingClientRect();
      const shift = Math.max(0,bounds.left + 8 - box.left) - Math.max(0,box.right - bounds.right + 8);
      const mirror = Number(player.style.getPropertyValue("--player-mirror")) || 1;
      thought.style.setProperty("--thought-shift",shift * mirror + "px");
      bubbleUntil = time + config.bubbleDurationMs;
    }

    function stopAction() {
      if (!action) return;
      action = undefined;
      player.removeAttribute("data-idle-action");
      player.removeAttribute("data-idle-sprite");
      sprite.remove();
    }

    function interrupt() {
      if (nextActionAt === undefined && !action && bubbleUntil === undefined) return;
      nextActionAt = undefined;
      stopAction();
      hideThought(true);
      player.removeAttribute("data-idle-breathing");
    }

    function begin(time) {
      action = choose(Object.keys(actions).filter(candidate => candidate !== lastAction));
      lastAction = action;
      started = time;
      const settings = actions[action];
      nextActionAt = time + settings.duration + randomDelay(config.idleActionIntervalMs);
      player.style.setProperty("--player-action-duration",settings.duration + "ms");
      player.dataset.idleAction = action;
      if (Math.random() < config.bubbleProbability[action] && config.lines[action].length && !bubbleBlocked()) {
        showThought(choose(config.lines[action]),time);
      }
    }

    function update(time) {
      if (debug !== config.PLAYER_IDLE_DEBUG) {
        debug = config.PLAYER_IDLE_DEBUG;
        interrupt();
        player.toggleAttribute("data-idle-debug",debug);
      }
      if (reducedMotion.matches || document.hidden) {
        interrupt();
        return;
      }
      if (nextActionAt === undefined) {
        nextActionAt = time + (debug ? 2000 : randomDelay(config.idleTriggerDelayMs));
        player.setAttribute("data-idle-breathing","");
      }
      if (bubbleUntil !== undefined) {
        if (bubbleBlocked()) hideThought(true);
        else if (time >= bubbleUntil) hideThought();
      }
      if (action && time - started >= actions[action].duration) stopAction();
      if (!action && time >= nextActionAt) begin(time);
      if (!action || !sprites.has(action)) return;
      const frames = sprites.get(action);
      const index = Math.min(frames.length - 1,Math.floor((time - started) / actions[action].duration * frames.length));
      if (sprite.src !== frames[index]) sprite.src = frames[index];
      if (!sprite.isConnected) {
        visual.append(sprite);
        player.setAttribute("data-idle-sprite","");
      }
    }

    new MutationObserver(interrupt).observe(document.querySelector("#game > dialog"),{
      attributes:true,attributeFilter:["open"]
    });
    document.addEventListener("visibilitychange",interrupt);
    return {update,interrupt};
  };
})();
