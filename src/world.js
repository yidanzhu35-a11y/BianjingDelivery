(() => {
  // Heights and foot positions are percentages of the game canvas.
  const BASE_CHARACTER_HEIGHT = 27;
  const CHARACTER_SCALE = 1.4;
  const GROUND_FAR_Y = 72;
  const GROUND_NEAR_Y = 88;
  const GROUND_FAR_SCALE = 0.85;
  const GROUND_NEAR_SCALE = 1.15;
  const PLAYER_START_Y = 82.5;

  const IDLE_SPRITE_PATH = "assets/cast/front.webp";
  const WALK_SPRITESHEET_PATH = "assets/cast/player-walk.png";
  const WALK_FRAME_COUNT = 8;
  // Cycles per percentage point of the canvas width actually travelled.
  const WALK_ANIM_SPEED = 1 / 25;
  const SPRITE_DEFAULT_FACING = "right";

  const mapScript = document.createElement("script");
  mapScript.src = "src/map.js";
  document.head.append(mapScript);

  const { scenes, route, choice, panel, close, image } = Game;
  const $ = selector => document.querySelector(selector);
  const keys = new Set();
  const movementKeys = new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"]);
  const player = document.createElement("div");
  player.className = "player";
  player.dataset.animation = "idle";
  player.innerHTML = '<div class="player-visual"><img class="player-idle-image" alt="我" draggable="false"><canvas class="player-walk-sprite" aria-hidden="true"></canvas></div>';
  const idleSprite = player.querySelector("img");
  idleSprite.src = IDLE_SPRITE_PATH;
  const walkCanvas = player.querySelector("canvas");
  const walkContext = walkCanvas.getContext("2d");
  const walkSheet = new Image();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playerIdle = Game.attachPlayerIdle(player);
  let walkPhase = 0;
  let paintedFrame = -1;

  // A missing or invalid sheet leaves the standing image available as a fallback.
  walkSheet.onload = () => {
    const frameWidth = walkSheet.naturalWidth / WALK_FRAME_COUNT;
    if (!walkContext || !Number.isInteger(frameWidth) || frameWidth < 1 || !walkSheet.naturalHeight) return;
    walkCanvas.width = frameWidth;
    walkCanvas.height = walkSheet.naturalHeight;
    paintWalkFrame();
    player.style.removeProperty("--player-stride");
    player.classList.add("has-walk-sprite");
  };
  walkSheet.src = WALK_SPRITESHEET_PATH;

  function paintWalkFrame() {
    const frame = Math.floor(walkPhase * WALK_FRAME_COUNT);
    if (frame === paintedFrame) return;
    const {width, height} = walkCanvas;
    walkContext.clearRect(0, 0, width, height);
    walkContext.drawImage(walkSheet, frame * width, 0, width, height, 0, 0, width, height);
    paintedFrame = frame;
  }

  function facePlayer(direction) {
    if (player.dataset.facing === direction) return;
    player.dataset.facing = direction;
    player.style.setProperty("--player-mirror", direction === SPRITE_DEFAULT_FACING ? 1 : -1);
  }

  function idlePlayer() {
    if (player.dataset.animation === "idle") return;
    player.dataset.animation = "idle";
    walkPhase = 0;
    player.style.removeProperty("--player-stride");
  }

  function animatePlayer(dx, dy) {
    if (dx) facePlayer(dx < 0 ? "left" : "right");
    const distance = Math.hypot(dx, dy * 9 / 16);
    if (!distance || reducedMotion.matches) {
      idlePlayer();
      return;
    }
    if (player.dataset.animation !== "walk") player.dataset.animation = "walk";
    walkPhase = (walkPhase + distance * WALK_ANIM_SPEED) % 1;
    if (player.classList.contains("has-walk-sprite")) {
      paintWalkFrame();
    } else {
      const stride = 1 - 0.015 * Math.sin(walkPhase * 2 * Math.PI) ** 2;
      player.style.setProperty("--player-stride", stride);
    }
  }

  let x, y, destination, nearby, actors, scene;
  let animatedNpcs = [];
  let disposeAmbient;
  const paused = () => Game.mapOpen || $("#cover").hidden === false || $("dialog").open || ($("#box3d") && !$("#box3d").hidden);

  const clampGroundY = y => Math.max(scene?.groundFarY ?? GROUND_FAR_Y, Math.min(scene?.groundNearY ?? GROUND_NEAR_Y, y));

  function placeActor(el, x, y, hasSprite, baseScale = 1) {
    el.style.left = x + "%";
    el.style.top = y + "%";
    el.style.zIndex = Math.round(y * 100);
    if (hasSprite) {
      const depth = (Math.max(GROUND_FAR_Y,Math.min(GROUND_NEAR_Y,y)) - GROUND_FAR_Y) / (GROUND_NEAR_Y - GROUND_FAR_Y);
      const scale = GROUND_FAR_SCALE + depth * (GROUND_NEAR_SCALE - GROUND_FAR_SCALE);
      el.style.height = BASE_CHARACTER_HEIGHT * CHARACTER_SCALE * scale * baseScale + "%";
    }
  }

  function enter(index, fromRight = false) {
    playerIdle.interrupt();
    disposeAmbient?.();
    Game.state.location = index;
    scene = scenes[route[index]];
    destination = null;
    x = index === 0 && !fromRight ? 33 : fromRight ? 87 : 13;
    y = clampGroundY(PLAYER_START_Y);
    idlePlayer();
    const world = $("#world");
    const background = image(route[index], "scenes");
    world.style.backgroundImage = "url(" + background + ")";
    disposeAmbient = scene.mountAmbient?.(world,background);
    $("#place").textContent = scene.name;
    $("#actors").replaceChildren(player);
    actors = scene.actors.map(actor => {
      const el = document.createElement("button");
      el.className = actor.sprite ? "npc" : "spot";
      el.dataset.actor = actor.sprite || "spot";
      placeActor(el, actor.x, actor.y, Boolean(actor.sprite), actor.baseScale);
      el.innerHTML = '<span>' + actor.name + '</span>';
      if (actor.sprite) el.innerHTML += `<img draggable="false" src="${image(actor.sprite,"cast")}" alt="">`;
      const entry = {...actor, el};
      entry.behavior = entry.attachBehavior?.(entry) ?? Game.attachNpcBehavior(entry);
      el.onclick = () => walkTo(entry);
      $("#actors").append(el);
      return entry;
    });
    animatedNpcs = actors.filter(actor => actor.behavior);
    $("#routes").replaceChildren();
    for (const direction of [-1,1]) {
      const next = scenes[route[index + direction]];
      if (!next) continue;
      const button = document.createElement("button");
      button.className = direction < 0 ? "west" : "east";
      button.textContent = direction < 0 ? "‹ " + next.name : next.name + " ›";
      button.onclick = () => destination = {x:direction < 0 ? 2 : 98, y:clampGroundY(86), action:() => travel(direction)};
      $("#routes").append(button);
    }
    scene.enter?.();
    Game.visitScrollHuntScene?.();
    Game.refresh();
    position();
  }

  Game.goToScene = i => {
    if (!paused() && Number.isInteger(i) && route[i] && i !== Game.state.location)
      enter(i, i < Game.state.location);
  };

  function travel(direction) {
    destination = null;
    const next = Game.state.location + direction;
    if (!route[next]) return;
    enter(next, direction < 0);
  }

  function walkTo(actor) {
    actor.behavior?.engage?.(x);
    destination = {
      x:actor.x + (actor.x > x ? -8 : 8),
      y:clampGroundY(actor.sprite ? actor.y : 83),
      actor,
      action:actor.action
    };
  }

  Game.refresh = () => {
    if (!scene) return;
    const s = Game.state;
    $("#goal").textContent = s.delivered ? "已送达 · 可自由探索" : scene.goal();
    $("#clues").classList.toggle("fresh", s.unread.length > 0);
    $("#money").textContent = s.coins + " 文";
    Game.refreshChronicleButton();
    $("#travel-report").hidden = !s.delivered;
    $("#clues").textContent = s.location === 3 && Game.canSolve() && !s.delivered ? "线索簿 · 交付" : "线索簿";
    for (const actor of actors) actor.el.classList.toggle("important", !!actor.active?.());
  };

  function position() {
    placeActor(player, x, y, true);
    nearby = null;
    let best = 13;
    for (const actor of actors) {
      const distance = Math.abs(actor.x-x) + (actor.sprite ? 0 : 4);
      if (distance < best) {
        best = distance;
        nearby = actor;
      }
    }
    $("#hint").textContent = nearby ? "E　" + nearby.name : "WASD / 方向键 移动　·　点击人物或路标前往";
  }

  $("#actors").onclick = event => {
    if (event.target !== $("#actors")) return;
    const rect = $("#actors").getBoundingClientRect();
    const tx = Math.max(3,Math.min(97,100*(event.clientX-rect.left)/rect.width));
    const ty = 100*(event.clientY-rect.top)/rect.height;
    destination = {x:tx,y:clampGroundY(ty)};
  };

  let last = 0;
  function frame(time) {
    requestAnimationFrame(frame);
    const step = Math.min(0.15,(time-last)/1000)*37;
    last = time;
    const gamePaused = paused();
    for (const actor of animatedNpcs) {
      actor.behavior.update(time,x,y,gamePaused || destination?.actor === actor,gamePaused ? undefined : nearby === actor);
    }
    scene?.updateAmbient?.(time,gamePaused || Boolean(destination?.actor));
    if (gamePaused) {
      playerIdle.interrupt();
      keys.clear();
      destination = null;
      idlePlayer();
      return;
    }
    const held = (letter,arrow) => Number(keys.has(letter) || keys.has(arrow));
    let dx = held("d","arrowright")-held("a","arrowleft");
    let dy = held("s","arrowdown")-held("w","arrowup");
    if (dx || dy) destination = null;
    if (destination) {
      playerIdle.interrupt();
      dx = destination.x - x;
      dy = (destination.y - y)*9/16;
      if (Math.hypot(dx,dy) <= step) {
        const action = destination.action;
        if (dx) facePlayer(dx < 0 ? "left" : "right");
        x = destination.x;
        y = destination.y;
        destination = null;
        idlePlayer();
        action?.();
        position();
        return;
      }
    }
    const length = Math.hypot(dx,dy);
    if (!length) {
      idlePlayer();
      if ([...keys].some(key => movementKeys.has(key))) playerIdle.interrupt();
      else playerIdle.update(time);
      return;
    }
    playerIdle.interrupt();
    const previousX = x;
    const previousY = y;
    x = Math.max(2,Math.min(98,x + step*dx/length));
    y = clampGroundY(y + step*dy/length*16/9);
    animatePlayer(x - previousX, y - previousY);
    if (x === 2 && dx < 0) travel(-1);
    if (x === 98 && dx > 0) travel(1);
    position();
  }

  function instructions() {
    const options = [choice("明白了",close,true)];
    if ($("#cover").hidden) options.push(choice("重新开始", () =>
      panel("重新接单？","本局调查将重来。已存下的见闻仍可查看。",[choice("继续本局",close),choice("重新开始",Game.start,true)])));
    panel("跑腿须知",`<p>替食店把一盒羊肉馒头送到虹桥边。订单淋了雨，得靠街坊的口信找到客人。</p>
      <p>用 WASD 或方向键走动，靠近后按 E 交谈。也可以点击人物或地面。点两侧路标可自由往返，随时回来继续调查。点击画面或按空格逐句交谈，红点表示线索簿有新记录。</p>
      <p>拼字可拖放。找周娘子学点茶，在盏里按住注水、拖动运筅。帮阿福分果子，按食单连起上下左右相邻的几份。按 C 看线索，B 看见闻，Esc 关闭。调查进度仅在本次打开期间保留。</p>`,options);
  }

  function startGame(playerName) {
    $("dialog").close();
    $("output").textContent = "";
    $("#cover").hidden = true;
    $("#world").hidden = false;
    Game.reset(playerName);
    facePlayer(SPRITE_DEFAULT_FACING);
    enter(0);
  }
  Game.start = () => Game.choosePlayerName(startGame);
  $("#start").onclick = Game.start;
  $("#guide").onclick = $("#help").onclick = instructions;
  $("#clues").onclick = Game.journal;
  $("#book").onclick = () => Game.collection();
  $("#travel-report").onclick = Game.summary;
  for (const type of ["pointerdown","click"]) {
    $("#world").addEventListener(type,() => playerIdle.interrupt(),true);
  }
  window.addEventListener("keydown", event => {
    if (paused() || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (movementKeys.has(key) || ["e","c","b","escape"].includes(key)) playerIdle.interrupt();
    if (key.startsWith("arrow")) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === "e" && nearby) {
      nearby.behavior?.engage?.(x);
      nearby.action();
    }
    if (key === "c") Game.journal();
    if (key === "b") Game.collection();
    if (key === "escape") {
      event.preventDefault();
      if ($("#box3d") && !$("#box3d").hidden) { Game.closeBox3d(); return; }
      instructions();
    }
  });
  window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => {
    keys.clear();
    playerIdle.interrupt();
  });
  requestAnimationFrame(frame);
})();
