(() => {
  const fonts = document.createElement("link");
  fonts.rel = "stylesheet";
  fonts.href = "src/game.css";
  const mapScript = document.createElement("script");
  mapScript.src = "src/map.js";
  document.head.append(fonts, mapScript);

  const { scenes, route, choice, panel, close, image } = Game;
  const $ = selector => document.querySelector(selector);
  const keys = new Set();
  const player = document.createElement("div");
  player.className = "player";
  player.innerHTML = '<img alt="我" draggable="false">';
  const sprite = player.firstChild;
  let x, y, destination, nearby, actors, scene;
  const paused = () => Game.mapOpen || $("#cover").hidden === false || $("dialog").open || ($("#box3d") && !$("#box3d").hidden);

  function enter(index, fromRight = false) {
    Game.state.location = index;
    scene = scenes[route[index]];
    destination = null;
    x = index === 0 && !fromRight ? 33 : fromRight ? 87 : 13;
    y = 85;
    sprite.src = image("front", "cast");
    sprite.dataset.pose = "front";
    sprite.style.transform = "";
    $("#world").style.backgroundImage = "url(" + image(route[index], "scenes") + ")";
    $("#place").textContent = scene.name;
    $("#actors").replaceChildren(player);
    actors = scene.actors.map(actor => {
      const el = document.createElement("button");
      el.className = actor.sprite ? "npc" : "spot";
      el.dataset.actor = actor.sprite || "spot";
      el.style.left = actor.x + "%";
      el.style.top = actor.y + "%";
      el.style.zIndex = Math.round(actor.y);
      el.innerHTML = '<span>' + actor.name + '</span>';
      if (actor.sprite) el.innerHTML += `<img draggable="false" src="${image(actor.sprite,"cast")}" alt="">`;
      el.onclick = () => walkTo(actor);
      $("#actors").append(el);
      return {...actor, el};
    });
    $("#routes").replaceChildren();
    for (const direction of [-1,1]) {
      const next = scenes[route[index + direction]];
      if (!next) continue;
      const button = document.createElement("button");
      button.className = direction < 0 ? "west" : "east";
      button.textContent = direction < 0 ? "‹ " + next.name : next.name + " ›";
      button.onclick = () => destination = {x:direction < 0 ? 2 : 98, y:86, action:() => travel(direction)};
      $("#routes").append(button);
    }
    scene.enter?.();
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
    destination = {x:actor.x + (actor.x > x ? -8 : 8), y:83, action:actor.action};
  }

  Game.refresh = () => {
    if (!scene) return;
    const s = Game.state;
    $("#goal").textContent = s.delivered ? "已送达 · 可自由探索" : scene.goal();
    $("#clues").classList.toggle("fresh", s.unread.length > 0);
    $("#money").textContent = s.coins + " 文";
    $("#book").textContent = "汴京见闻录　" + s.unlocked.length + "/5";
    $("#clues").textContent = s.location === 3 && Game.canSolve() && !s.delivered ? "线索簿 · 交付" : "线索簿";
    for (const actor of actors) actor.el.classList.toggle("important", !!actor.active?.());
  };

  function position() {
    player.style.left = x + "%";
    player.style.top = y + "%";
    player.style.zIndex = Math.round(y);
    player.style.height = (26 + (y-73)*0.26) + "%";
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

  const floor = x => scene.floor?.(x) ?? 73;
  $("#actors").onclick = event => {
    if (event.target !== $("#actors")) return;
    const rect = $("#actors").getBoundingClientRect();
    const tx = Math.max(3,Math.min(97,100*(event.clientX-rect.left)/rect.width));
    const ty = 100*(event.clientY-rect.top)/rect.height;
    destination = {x:tx,y:Math.max(floor(tx),Math.min(94,ty))};
  };

  let last = 0;
  function frame(time) {
    requestAnimationFrame(frame);
    const step = Math.min(0.15,(time-last)/1000)*37;
    last = time;
    if (paused()) {
      keys.clear();
      destination = null;
      player.classList.remove("moving");
      return;
    }
    const held = (letter,arrow) => Number(keys.has(letter) || keys.has(arrow));
    let dx = held("d","arrowright")-held("a","arrowleft");
    let dy = held("s","arrowdown")-held("w","arrowup");
    if (dx || dy) destination = null;
    if (destination) {
      dx = destination.x - x;
      dy = (destination.y - y)*9/16;
      if (Math.hypot(dx,dy) <= step) {
        const action = destination.action;
        x = destination.x;
        y = destination.y;
        destination = null;
        player.classList.remove("moving");
        action?.();
        position();
        return;
      }
    }
    const length = Math.hypot(dx,dy);
    player.classList.toggle("moving", length > 0);
    if (!length) return;
    x = Math.max(2,Math.min(98,x + step*dx/length));
    y = Math.max(floor(x),Math.min(94,y + step*dy/length*16/9));
    const pose = Math.abs(dx) > Math.abs(dy) ? "side" : dy < 0 ? "back" : "front";
    if (sprite.dataset.pose !== pose) sprite.src = image(pose,"cast");
    sprite.dataset.pose = pose;
    sprite.style.transform = pose === "side" && dx < 0 ? "scaleX(-1)" : "";
    if (x === 2 && dx < 0) travel(-1);
    if (x === 98 && dx > 0) travel(1);
    position();
  }

  function instructions() {
    const options = [choice("明白了",close,true)];
    if ($("#cover").hidden) options.push(choice("重新开始", () =>
      panel("重新接单？","本局调查和图鉴进度将清空。",[choice("继续本局",close),choice("重新开始",Game.start,true)])));
    panel("跑腿须知",`<p>替食店把一盒羊肉馒头送到虹桥边。订单淋了雨，得靠街坊的口信找到客人。</p>
      <p>用 WASD 或方向键走动，靠近后按 E 交谈。也可以点击人物或地面。点两侧路标可自由往返，随时回来继续调查。点击画面或按空格逐句交谈，红点表示线索簿有新记录。</p>
      <p>拼字可拖放，装果子时先选筐，再点按或长按果子。按 C 查看线索，按 B 翻阅见闻录，Esc 关闭面板。通关后可以回城补齐见闻。进度仅在本次打开期间保留。</p>`,options);
  }

  Game.start = () => {
    $("dialog").close();
    $("output").textContent = "";
    $("#cover").hidden = true;
    $("#world").hidden = false;
    Game.reset();
    enter(0);
  };
  $("#start").onclick = Game.start;
  $("#guide").onclick = $("#help").onclick = instructions;
  $("#clues").onclick = Game.journal;
  $("#book").onclick = () => Game.collection();
  window.addEventListener("keydown", event => {
    if (paused() || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key.startsWith("arrow")) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === "e") nearby?.action();
    if (key === "c") Game.journal();
    if (key === "b") Game.collection();
    if (key === "escape") {
      event.preventDefault();
      if ($("#box3d") && !$("#box3d").hidden) { Game.closeBox3d(); return; }
      instructions();
    }
  });
  window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  requestAnimationFrame(frame);
})();
