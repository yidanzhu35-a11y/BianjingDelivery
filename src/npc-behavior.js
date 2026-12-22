const NPC_BEHAVIOR_CONFIG = {
  cook: {
    defaultFacing: "right",
    breathScale: 1.018,
    turnDuration: 220,
    opening: {
      available: state => !state.order,
      delay: 500,
      retryAfter: 7000,
      duration: 3000,
      call: "{{playerName}}！快来领你的第一单！",
      reminder: "{{playerName}}，包子要凉啦，快过来！",
      gesture: {lean:3.5, lift:1.045, duration:420}
    },
    hawking: {
      turnInterval: [3000,5000],
      barkInterval: [5000,9000],
      duration: 2800,
      lines: [
        "卖包子啦——刚蒸好的热包子！",
        "客人里面请，大肉包来啦！",
        "热腾腾的大包子，香着呢！",
        "走过路过别错过，卖包子啦！"
      ],
      gesture: {lean:1.8, lift:1.028, duration:370}
    },
    // Optional single-row PNG sheets, e.g. {src:"assets/cast/cook-call.png", frames:8, fps:12}.
    callingSprite: null,
    interactingSprite: null,
    hawkingSprite: null
  },
  zhou: {
    allowRandomFlip: false,
    followPlayerFacing: false,
    breathScale: 1.014,
    calm: {breathDuration:4000, swayDuration:6100, swayLeft:-0.4, swayRight:0.5},
    steam: {
      enabled: true,
      steamOffsetX: "42%",
      steamOffsetY: "28%",
      count: 3,
      duration: 4700,
      opacity: 0.54
    },
    greeting: {scale:0.97, sink:2.5, duration:450, cooldown:3500},
    hawking: {
      barkInterval: [8000,12000],
      duration: 3300,
      lines: [
        "春风还凉，歇脚饮盏热茶吧。",
        "刚沏好的嫩芽，茶香正好呢。",
        "找卖果子的阿福？顺前头虹桥上去便瞧见了。",
        "河边风急，{{playerName}}送食路上当心些。",
        "坐一会儿再走也无妨，茶水给你留着。"
      ]
    }
  }
};

(() => {
  const CALLING_PLAYER = "CALLING_PLAYER";
  const INTERACTING = "INTERACTING";
  const IDLE_HAWKING = "IDLE_HAWKING";
  const calledThisGame = new WeakMap();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const randomDelay = ([min,max]) => min + Math.random() * (max - min);

  function addCalmMotion(visual, settings) {
    visual.classList.add("npc-calm");
    visual.style.setProperty("--npc-calm-breath-duration",settings.breathDuration + "ms");
    visual.style.setProperty("--npc-calm-sway-duration",settings.swayDuration + "ms");
    visual.style.setProperty("--npc-calm-sway-left",settings.swayLeft + "deg");
    visual.style.setProperty("--npc-calm-sway-right",settings.swayRight + "deg");
  }

  function addTeaSteam(visual, settings) {
    const steam = document.createElement("i");
    steam.className = "npc-tea-steam";
    steam.setAttribute("aria-hidden","true");
    steam.style.left = settings.steamOffsetX;
    steam.style.top = settings.steamOffsetY;
    steam.style.setProperty("--npc-steam-duration",settings.duration + "ms");
    steam.style.setProperty("--npc-steam-opacity",settings.opacity);
    for (let index = 0; index < settings.count; index++) {
      const wisp = document.createElement("i");
      wisp.className = "npc-tea-wisp";
      wisp.style.left = (index - (settings.count - 1) / 2) * 16 + "%";
      wisp.style.animationDelay = -settings.duration * index / settings.count + "ms";
      steam.append(wisp);
    }
    visual.append(steam);
  }

  function poseKeyframes(poses) {
    return poses.map(({at,y,scale,lean}) => ({
      offset:at, translate:"0 " + y + "px", "--npc-curtsy-scale":String(scale),
      ...(lean === undefined ? {} : {rotate:lean + "deg"})
    }));
  }

  function addProximityGreeting(el, visual, overhead, settings) {
    if (settings.glow !== false) overhead.classList.add("npc-greeting-overhead");
    const poses = settings.poses ?? [
      {at:0, y:0, scale:1},
      {at:.5, y:settings.sink, scale:settings.scale},
      {at:1, y:0, scale:1}
    ];
    const keyframes = poseKeyframes(poses);
    let wasNearby = false;
    let nextGreeting = 0;
    let curtsey;
    return (nearby, time) => {
      el.toggleAttribute("data-npc-near",nearby === true);
      // A modal makes E unavailable without moving the player across the boundary.
      if (nearby === undefined) {
        if (settings.stopOnPause && curtsey) {
          curtsey.cancel();
          curtsey = null;
        }
        return;
      }
      if (nearby && !wasNearby && time >= nextGreeting && !reducedMotion.matches) {
        nextGreeting = time + settings.cooldown;
        curtsey?.cancel();
        curtsey = visual.animate(keyframes,{duration:settings.duration,easing:"ease-in-out"});
      }
      wasNearby = nearby;
    };
  }

  function addSpriteSheets(visual, config) {
    const sources = {
      [CALLING_PLAYER]: config.callingSprite,
      [INTERACTING]: config.interactingSprite,
      [IDLE_HAWKING]: config.hawkingSprite
    };
    const sheets = new Map();
    for (const [state, source] of Object.entries(sources)) {
      if (!source?.src || !Number.isInteger(source.frames) || source.frames < 1 || !(source.fps > 0)) continue;
      const image = new Image();
      image.onload = () => {
        const width = image.naturalWidth / source.frames;
        if (width >= 1 && Number.isInteger(width) && image.naturalHeight) {
          sheets.set(state, {image, width, frames:source.frames, fps:source.fps});
        }
      };
      image.src = source.src;
    }
    if (!Object.values(sources).some(source => source?.src)) return;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.className = "npc-sheet";
    canvas.hidden = true;
    visual.append(canvas);
    let previousSheet;
    let previousFrame = -1;

    return (state, elapsed) => {
      const sheet = sheets.get(state);
      if (!sheet || reducedMotion.matches) {
        canvas.hidden = true;
        visual.classList.remove("npc-sheet-playing");
        return;
      }
      const frame = Math.floor(elapsed / 1000 * sheet.fps) % sheet.frames;
      if (sheet !== previousSheet) {
        canvas.width = sheet.width;
        canvas.height = sheet.image.naturalHeight;
      }
      if (sheet !== previousSheet || frame !== previousFrame) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(sheet.image, frame * canvas.width, 0, canvas.width, canvas.height,
          0, 0, canvas.width, canvas.height);
        previousSheet = sheet;
        previousFrame = frame;
      }
      canvas.hidden = false;
      visual.classList.add("npc-sheet-playing");
    };
  }

  Game.attachNpcBehavior = actor => {
    const config = NPC_BEHAVIOR_CONFIG[actor.sprite];
    if (!config) return;
    const {el} = actor;
    const image = el.querySelector("img");
    const label = el.querySelector("span");
    const visual = document.createElement("i");
    visual.className = "npc-visual";
    image.replaceWith(visual);
    visual.append(image);
    const overhead = document.createElement("i");
    overhead.className = "npc-overhead";
    const bark = document.createElement("small");
    bark.className = "npc-bark";
    bark.setAttribute("aria-hidden","true");
    label.replaceWith(overhead);
    overhead.append(label,bark);
    el.classList.add("npc-behavior");
    el.style.setProperty("--npc-breath",config.breathScale);
    if (config.turnDuration) el.style.setProperty("--npc-turn-duration",config.turnDuration + "ms");
    if (config.calm) addCalmMotion(visual,config.calm);
    if (config.steam?.enabled) addTeaSteam(visual,config.steam);
    config.decorate?.({el,visual,label});
    const updateGreeting = config.greeting ? addProximityGreeting(el,visual,overhead,config.greeting) : null;
    const renderSheet = addSpriteSheets(visual, config);
    const idleGesture = config.idleGesture;
    const idlePoses = idleGesture ? poseKeyframes(idleGesture.poses) : null;

    const run = Game.state;
    if (!calledThisGame.has(run)) calledThisGame.set(run, new Set());
    const called = calledThisGame.get(run);
    let opening = Boolean(config.opening && !called.has(actor.sprite) && config.opening.available(run));
    let firstCallAt;
    let reminded = false;
    let state;
    let facing = config.defaultFacing;
    let gesture;
    let time = 0;
    let visualTime = 0;
    let previousTime = performance.now();
    let previousX, previousY;
    let lastMovedAt = 0;
    let stateSince = 0;
    let hideAt = Infinity;
    let turnAt = Infinity;
    let hawkAt = Infinity;
    let idleGestureAt = Infinity;
    let lastBark = -1;
    let previousLines;

    function hideBark() {
      bark.removeAttribute("data-kind");
      hideAt = Infinity;
    }

    function setState(next) {
      if (state === next) return;
      state = next;
      stateSince = visualTime;
      el.dataset.npcState = state;
      hideBark();
      gesture?.cancel();
      if (state === IDLE_HAWKING) {
        if (config.allowRandomFlip !== false) turnAt = time + randomDelay(config.hawking.turnInterval);
        if (!config.hawking.managed) hawkAt = time + randomDelay(config.hawking.barkInterval);
        if (idleGesture) idleGestureAt = time + randomDelay(idleGesture.interval);
      }
    }

    function face(direction) {
      if (facing === direction) return;
      facing = direction;
      visual.style.setProperty("--npc-facing",direction === config.defaultFacing ? 1 : -1);
    }

    function facePlayer(playerX) {
      if (config.followPlayerFacing !== false && playerX !== actor.x) face(playerX < actor.x ? "left" : "right");
    }

    function emphasize(motion) {
      if (reducedMotion.matches) return;
      gesture?.cancel();
      const lean = facing === "left" ? -motion.lean : motion.lean;
      gesture = visual.animate([
        {rotate:"0deg", transform:"scaleY(1)"},
        {rotate:lean + "deg", transform:`scaleY(${motion.lift})`},
        {rotate:"0deg", transform:"scaleY(1)"}
      ], {duration:motion.duration,easing:"ease-in-out"});
    }

    function showBark(text, kind, settings) {
      bark.textContent = Game.formatDialogueText(text);
      bark.dataset.kind = kind;
      hideAt = time + settings.duration;
      if (settings.gesture) emphasize(settings.gesture);
    }

    function update(timeStamp, playerX, playerY, blocked, nearby) {
      const elapsed = Math.max(0, Math.min(200,timeStamp - previousTime));
      previousTime = timeStamp;
      visualTime += elapsed;
      updateGreeting?.(nearby,visualTime);
      if (playerX !== previousX || playerY !== previousY) {
        lastMovedAt = time;
        previousX = playerX;
        previousY = playerY;
      }
      if (blocked) {
        // Pause the NPC's schedule while a panel has control.
        setState(INTERACTING);
        facePlayer(playerX);
        renderSheet?.(state,visualTime - stateSince);
        return;
      }

      time += elapsed;
      if (time >= hideAt) hideBark();
      if (opening && !config.opening.available(run)) opening = false;
      if (opening && time >= config.opening.delay) {
        setState(CALLING_PLAYER);
        facePlayer(playerX);
        if (firstCallAt === undefined) {
          firstCallAt = time;
          called.add(actor.sprite);
          showBark(config.opening.call,"calling",config.opening);
        } else if (!reminded && time - Math.max(firstCallAt,lastMovedAt) >= config.opening.retryAfter) {
          reminded = true;
          showBark(config.opening.reminder,"calling",config.opening);
        }
      } else {
        setState(IDLE_HAWKING);
        if (time >= idleGestureAt) {
          if (!reducedMotion.matches) {
            gesture?.cancel();
            gesture = visual.animate(idlePoses,{duration:idleGesture.duration,easing:"ease-in-out"});
          }
          idleGestureAt = time + randomDelay(idleGesture.interval);
        }
        if (time >= turnAt) {
          face(facing === "left" ? "right" : "left");
          emphasize(config.hawking.gesture);
          turnAt = time + randomDelay(config.hawking.turnInterval);
        }
        if (time >= hawkAt) {
          const source = config.hawking.lines;
          const lines = typeof source === "function" ? source(run) : source;
          if (lines !== previousLines) {
            previousLines = lines;
            lastBark = -1;
          }
          if (lines.length) {
            const skipLast = lastBark >= 0 && lines.length > 1;
            const index = Math.floor(Math.random() * (lines.length - Number(skipLast)));
            lastBark = skipLast && index >= lastBark ? index + 1 : index;
            showBark(lines[lastBark],"hawking",config.hawking);
          }
          hawkAt = time + randomDelay(config.hawking.barkInterval);
        }
      }
      renderSheet?.(state,visualTime - stateSince);
    }

    return {
      update,
      showAmbient(text) {
        if (state !== IDLE_HAWKING) return false;
        showBark(text,"hawking",{duration:Infinity});
        return true;
      },
      hideAmbient:hideBark,
      engage(playerX) {
        opening = false;
        called.add(actor.sprite);
        setState(INTERACTING);
        facePlayer(playerX);
      }
    };
  };
})();
