(() => {
  const levels = SCROLL_HUNT_LEVELS;
  const storageKey = "game_scroll_hunts_v1";
  const found = new Set();
  const visited = new Set();
  const prompted = new Set();
  const misses = {};
  const dialog = document.querySelector("#game > dialog");
  const world = document.querySelector("#world");
  const entry = document.querySelector("#scroll-hunt-entry");
  const tip = document.querySelector("#scroll-hunt-tip");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const interactionStyles = new Set(["speech","shop-signboard-dialog","shop-tasting","shop-food-card","market-teapot-dialog","inventory","food"]);
  let pendingPrompt;
  let promptTimer;
  let disposeView;

  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    for (const {id} of levels) {
      if (saved?.found?.includes(id)) found.add(id);
      if (found.has(id) || saved?.visited?.includes(id)) visited.add(id);
      if (saved?.prompted?.includes(id)) prompted.add(id);
      if (Number.isSafeInteger(saved?.misses?.[id]) && saved.misses[id] >= 0) misses[id] = saved.misses[id];
    }
  } catch {
    // A restricted storage context can still play this feature.
  }

  function save() {
    try {
      sessionStorage.setItem(storageKey,JSON.stringify({
        found:[...found],visited:[...visited],prompted:[...prompted],misses
      }));
    } catch {
      // Keep discoveries in memory for this page.
    }
  }

  Game.foundScrollHunts = found;
  Game.visitedScrollHunts = visited;
  Game.scrollHuntProgress = () => found.size + "/" + levels.length;

  function currentLevel() {
    return levels.find(level => level.scene === Game.route[Game.state.location]);
  }

  function hidePrompt() {
    clearTimeout(promptTimer);
    tip.hidden = true;
  }

  function refreshEntry() {
    const level = currentLevel();
    const completed = found.has(level?.id);
    entry.toggleAttribute("data-found",completed);
    entry.querySelector(".hunt-entry-mark").hidden = !completed;
    entry.querySelector(".hunt-entry-dot").hidden = completed;
    entry.setAttribute("aria-label",completed ? "画中寻味，当前场景已寻得" : "画中寻味，寻找当前场景");
  }

  Game.visitScrollHuntScene = () => {
    hidePrompt();
    pendingPrompt = undefined;
    const level = currentLevel();
    if (!level) return;
    visited.add(level.id);
    save();
    refreshEntry();
  };

  Game.noteScrollHuntPanel = style => {
    hidePrompt();
    if (world.hidden || !style?.split(" ").some(value => interactionStyles.has(value))) return;
    const level = currentLevel();
    if (level && !found.has(level.id) && !prompted.has(level.id)) pendingPrompt = level.id;
  };

  Game.maybeShowScrollHuntPrompt = () => {
    if (!pendingPrompt || world.hidden || dialog.open || Game.mapOpen ||
        document.querySelector("#box3d:not([hidden])")) return;
    if (currentLevel()?.id !== pendingPrompt || found.has(pendingPrompt) || prompted.has(pendingPrompt)) {
      pendingPrompt = undefined;
      return;
    }
    prompted.add(pendingPrompt);
    pendingPrompt = undefined;
    save();
    hidePrompt();
    tip.hidden = false;
    promptTimer = setTimeout(hidePrompt,6500);
  };

  function tabs(level) {
    return levels.map(item => {
      const unlocked = visited.has(item.id);
      const done = found.has(item.id);
      const scene = Game.scenes[item.scene].name;
      return `<button type="button" class="hunt-level-tab" data-hunt-level="${item.id}"
        aria-pressed="${item === level}" ${unlocked ? "" : "disabled"}>
        <span>${scene}</span><small>${done ? "已寻得" : unlocked ? "待寻味" : "未到访"}</small>
      </button>`;
    }).join("");
  }

  Game.scrollHuntTargets = level => level.targets.map((target,index) =>
      `<i class="hunt-target" aria-hidden="true" ${index === 0 ? "data-primary" : ""}
          style="left:${target.x}%;top:${target.y}%;width:${target.w}%;height:${target.h}%"></i>`).join("");
  function showLevel(level) {
    disposeView?.();
    const complete = found.has(level.id);
    const targets = Game.scrollHuntTargets(level);
    Game.panel("画中寻味",`
      <div class="hunt-progress"><span>北宋张择端《清明上河图》卷</span><b aria-live="polite">已集印 <span id="hunt-count" data-rv-ignore>${found.size} / ${levels.length}</span></b></div>
      <div class="hunt-tabs" role="group" aria-label="寻味关卡">${tabs(level)}</div>
      <div class="hunt-heading">
        <div><h3>${level.title}</h3><p>${level.hint}</p></div>
        <div class="hunt-stamp" ${complete ? "" : "hidden"} aria-label="寻味印章">${level.stamp}</div>
      </div>
      <div class="hunt-tools" role="group" aria-label="画卷操作">
        <button type="button" data-hunt-action="zoom-in" disabled>放大 ＋</button>
        <button type="button" data-hunt-action="zoom-out" disabled>缩小 −</button>
        <span class="hunt-scale" aria-live="polite" data-rv-ignore>1×</span>
        <button type="button" data-hunt-action="reset" disabled>重置视野</button>
        <button type="button" data-hunt-action="hint" ${!complete && (misses[level.id] || 0) >= 2 ? "" : "disabled"}>寻味提示</button>
      </div>
      <div class="hunt-feedback-row">
        <p class="hunt-feedback" role="status" data-rv-ignore>${complete ? "已寻得 · 可继续放大细看" : "拖动浏览画卷 · 点击你找到的目标"}</p>
        <button type="button" class="hunt-read" ${complete ? "" : "hidden"}>查看解说 ›</button>
      </div>
      <div class="hunt-viewport" tabindex="0" aria-label="拖动画卷，点击目标。方向键移动光标，回车寻物">
        <div class="hunt-plane" ${complete ? "data-found" : ""}>
          <img src="${level.image}" alt="${level.alt}" draggable="false" decoding="async">${targets}
        </div>
        <i class="hunt-cursor" aria-hidden="true" hidden></i>
      </div>
      <article class="hunt-discovery" ${complete ? "" : "hidden"}>
        <h3>画中发现</h3>
        <p class="chronicle-history">${level.story}</p>
        <div class="chronicle-meta"><small class="chronicle-reference"><b>古画与文献出处：</b>${level.source}</small></div>
      </article>`,
      [Game.choice("合上",Game.close,true)],{style:"shop-paper scroll-hunt",onClose:() => {
        disposeView?.();
        disposeView = undefined;
      }});

    for (const button of dialog.querySelectorAll("[data-hunt-level]")) {
      button.onclick = () => {
        const destination = levels.find(item => item.id === button.dataset.huntLevel);
        if (destination && visited.has(destination.id) && destination !== level) showLevel(destination);
      };
    }
    const tab = dialog.querySelector('[aria-pressed="true"][data-hunt-level]');
    tab?.focus({preventScroll:true});

    const viewport = dialog.querySelector(".hunt-viewport");
    const plane = viewport.querySelector(".hunt-plane");
    const image = plane.querySelector("img");
    const cursor = viewport.querySelector(".hunt-cursor");
    const zoomIn = dialog.querySelector('[data-hunt-action="zoom-in"]');
    const zoomOut = dialog.querySelector('[data-hunt-action="zoom-out"]');
    const reset = dialog.querySelector('[data-hunt-action="reset"]');
    const hintButton = dialog.querySelector('[data-hunt-action="hint"]');
    const scale = dialog.querySelector(".hunt-scale");
    const feedback = dialog.querySelector(".hunt-feedback");
    const stamp = dialog.querySelector(".hunt-stamp");
    const discovery = dialog.querySelector(".hunt-discovery");
    const read = dialog.querySelector(".hunt-read");
    read.onclick = () => discovery.scrollIntoView({block:"start",behavior:reducedMotion.matches ? "instant" : "smooth"});
    let width = 0, height = 0, zoom = 1, x = 0, y = 0;
    let viewWidth = 0, viewHeight = 0;
    let drag;
    let disposed = false;
    let cursorX, cursorY;
    let animationTimer;
    const clamp = (value,min,max) => Math.min(max,Math.max(min,value));

    function position() {
      if (!width || !height) return;
      const w = width * zoom;
      const h = height * zoom;
      x = w > viewport.clientWidth ? clamp(x,viewport.clientWidth - w,0) : (viewport.clientWidth - w) / 2;
      y = h > viewport.clientHeight ? clamp(y,viewport.clientHeight - h,0) : (viewport.clientHeight - h) / 2;
      plane.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
      plane.style.setProperty("--hunt-zoom",zoom);
      const value = Number(zoom.toFixed(1)) + "×";
      if (scale.textContent !== value) scale.textContent = value;
      zoomIn.disabled = zoom >= 2.6;
      zoomOut.disabled = zoom <= 1;
      reset.disabled = false;
    }

    function stopAnimation() {
      clearTimeout(animationTimer);
      if (!plane.classList.contains("hunt-moving")) return;
      const rendered = plane.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      zoom = clamp(rendered.width / width,1,2.6);
      x = rendered.left - bounds.left - viewport.clientLeft;
      y = rendered.top - bounds.top - viewport.clientTop;
      plane.classList.remove("hunt-moving");
      position();
    }

    function animatePosition() {
      if (!reducedMotion.matches) {
        plane.classList.add("hunt-moving");
        clearTimeout(animationTimer);
        animationTimer = setTimeout(() => plane.classList.remove("hunt-moving"),360);
      }
      position();
    }

    function fit() {
      if (disposed || !image.naturalWidth || !viewport.clientWidth || !viewport.clientHeight) return;
      stopAnimation();
      const centerX = width ? (viewWidth / 2 - x) / (width * zoom) : .5;
      const centerY = height ? (viewHeight / 2 - y) / (height * zoom) : .5;
      viewWidth = viewport.clientWidth;
      viewHeight = viewport.clientHeight;
      const ratio = Math.min(viewport.clientWidth / image.naturalWidth,viewport.clientHeight / image.naturalHeight);
      width = image.naturalWidth * ratio;
      height = image.naturalHeight * ratio;
      plane.style.width = width + "px";
      plane.style.height = height + "px";
      x = viewport.clientWidth / 2 - centerX * width * zoom;
      y = viewport.clientHeight / 2 - centerY * height * zoom;
      position();
    }

    function zoomTo(value,anchorX = viewport.clientWidth / 2,anchorY = viewport.clientHeight / 2) {
      if (!width) return;
      stopAnimation();
      const next = clamp(Number(value.toFixed(2)),1,2.6);
      x = anchorX - (anchorX - x) * next / zoom;
      y = anchorY - (anchorY - y) * next / zoom;
      zoom = next;
      position();
    }

    function resetView() {
      if (!width) return;
      stopAnimation();
      zoom = 1;
      x = (viewport.clientWidth - width) / 2;
      y = (viewport.clientHeight - height) / 2;
      animatePosition();
    }

    function hint() {
      if (!width || found.has(level.id) || (misses[level.id] || 0) < 2) return;
      stopAnimation();
      const target = level.targets[0];
      zoom = 1.5;
      x = viewport.clientWidth / 2 - (target.x + target.w / 2) / 100 * width * zoom;
      y = viewport.clientHeight / 2 - (target.y + target.h / 2) / 100 * height * zoom;
      plane.setAttribute("data-hint","");
      feedback.textContent = "留意虚线金圈内的细节，再亲自试着点一下。";
      animatePosition();
    }

    function reveal() {
      if (found.has(level.id)) return;
      found.add(level.id);
      Game.state.travel.hunts.add(level.id);
      save();
      refreshEntry();
      Game.noteBookDiscovery("hunt",level.id);
      plane.removeAttribute("data-hint");
      plane.setAttribute("data-found","");
      stamp.hidden = false;
      stamp.classList.add("hunt-stamp-new");
      discovery.hidden = false;
      discovery.classList.add("hunt-discovery-new");
      read.hidden = false;
      feedback.textContent = "寻得！印章已收录，继续向下翻阅画中解说。";
      dialog.querySelector("#hunt-count").textContent = found.size + " / " + levels.length;
      tab.querySelector("small").textContent = "已寻得";
      hintButton.disabled = true;
    }

    function guess(clientX,clientY) {
      if (!width || found.has(level.id)) return;
      const bounds = plane.getBoundingClientRect();
      const px = (clientX - bounds.left) / bounds.width * 100;
      const py = (clientY - bounds.top) / bounds.height * 100;
      if (px < 0 || px > 100 || py < 0 || py > 100) return;
      if (level.targets.some(target => px >= target.x && px <= target.x + target.w &&
          py >= target.y && py <= target.y + target.h)) {
        reveal();
        return;
      }
      const ripple = document.createElement("i");
      ripple.className = "hunt-miss-ripple";
      ripple.style.left = px + "%";
      ripple.style.top = py + "%";
      plane.append(ripple);
      setTimeout(() => ripple.remove(),650);
      misses[level.id] = (misses[level.id] || 0) + 1;
      save();
      hintButton.disabled = misses[level.id] < 2;
      feedback.textContent = misses[level.id] < 2 ?
        "此处似乎不是目标，可拖动或放大画卷再仔细看看～" :
        "此处似乎不是目标。可以先用「寻味提示」再仔细观察。";
    }

    viewport.addEventListener("pointerdown",event => {
      if (drag) {
        drag.moved = true;
        return;
      }
      if (!width || event.button !== 0) return;
      stopAnimation();
      cursor.hidden = true;
      drag = {id:event.pointerId,startX:event.clientX,startY:event.clientY,x,y,moved:false};
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener("pointermove",event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx,dy) >= 6) drag.moved = true;
      if (!drag.moved) return;
      viewport.classList.add("hunt-dragging");
      x = drag.x + dx;
      y = drag.y + dy;
      position();
    });
    function endDrag(event,cancelled = false) {
      if (!drag || drag.id !== event.pointerId) return;
      const click = !cancelled && !drag.moved &&
        Math.hypot(event.clientX - drag.startX,event.clientY - drag.startY) < 6;
      drag = undefined;
      viewport.classList.remove("hunt-dragging");
      if (click) guess(event.clientX,event.clientY);
    }
    viewport.addEventListener("pointerup",endDrag);
    viewport.addEventListener("pointercancel",event => endDrag(event,true));
    viewport.addEventListener("lostpointercapture",event => endDrag(event,true));

    viewport.addEventListener("wheel",event => {
      if (!width || drag) return;
      event.preventDefault();
      const bounds = viewport.getBoundingClientRect();
      zoomTo(zoom + (event.deltaY < 0 ? .2 : -.2),
        event.clientX - bounds.left - viewport.clientLeft,event.clientY - bounds.top - viewport.clientTop);
    },{passive:false});

    // Keyboard users can move a reticle, pan with Shift + arrows and confirm with Enter.
    viewport.addEventListener("keydown",event => {
      if (!width) return;
      const directions = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const direction = directions[event.key];
      if (direction) {
        event.preventDefault();
        stopAnimation();
        const [dx,dy] = direction;
        if (event.shiftKey) {
          x -= dx * 36;
          y -= dy * 36;
          position();
        } else {
          cursorX = clamp((cursorX ?? viewport.clientWidth / 2) + dx * 18,
            Math.max(0,x),Math.min(viewport.clientWidth,x + width * zoom));
          cursorY = clamp((cursorY ?? viewport.clientHeight / 2) + dy * 18,
            Math.max(0,y),Math.min(viewport.clientHeight,y + height * zoom));
          cursor.style.left = cursorX + "px";
          cursor.style.top = cursorY + "px";
          cursor.hidden = false;
        }
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const bounds = viewport.getBoundingClientRect();
        guess(bounds.left + viewport.clientLeft + (cursorX ?? viewport.clientWidth / 2),
          bounds.top + viewport.clientTop + (cursorY ?? viewport.clientHeight / 2));
      }
    });

    zoomIn.onclick = () => zoomTo(zoom + .2);
    zoomOut.onclick = () => zoomTo(zoom - .2);
    reset.onclick = resetView;
    hintButton.onclick = hint;
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    if (image.complete && image.naturalWidth) fit();
    else image.addEventListener("load",fit,{once:true});
    image.addEventListener("error",() => {
      if (!disposed) feedback.textContent = "画卷未能展开，请合上后再试。";
    },{once:true});
    disposeView = () => {
      disposed = true;
      observer.disconnect();
      clearTimeout(animationTimer);
      if (drag && viewport.hasPointerCapture(drag.id)) viewport.releasePointerCapture(drag.id);
      drag = undefined;
    };
  }

  Game.openScrollHunt = (id = currentLevel()?.id) => {
    if (world.hidden || dialog.open || Game.mapOpen || document.querySelector("#box3d:not([hidden])")) return;
    const level = levels.find(item => item.id === id && visited.has(id));
    if (!level) return;
    pendingPrompt = undefined;
    hidePrompt();
    showLevel(level);
  };
  entry.onclick = () => Game.openScrollHunt();
  tip.onclick = () => Game.openScrollHunt();
})();
