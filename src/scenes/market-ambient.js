const MARKET_AMBIENT_CONFIG = {
  // Positions are percentages of the original background, before it is cropped.
  AMBIENT_DEBUG_MODE: false,
  SHOW_AMBIENT_PEDESTRIANS: true,
  STEAM_ORIGIN_X: 15.85,
  STEAM_ORIGIN_Y: 46.25,
  STEAM_PARTICLE_COUNT: 6,
  STEAM_DRIFT_SPEED: 0.17,
  STEAM_OPACITY: 0.34,
  steam: {rise:10.9, rightDrift:3.2, curl:0.42, radius:[0.48,1.95]},
  bridge: {
    // A clean plate with the same bridge framing uses these same points.
    // If the new framing changes, align both the walkway and upper rail in debug mode.
    start: {x:39.8,y:38.7},
    peak: {x:67.4,y:25.4},
    end: {x:100,y:42.7},
    railTop: [
      [37.8,39.2],[42.7,34.9],[46.8,31.6],[51.6,28.0],[56.5,25.0],
      [61.4,23.65],[66.25,23.15],[70.4,23.35],[75.2,25.0],[80.5,28.1],
      [85.3,31.45],[90.2,35.2],[95.4,38.0],[100,39.7]
    ],
    pedestrianCount: 12,
    crossingSeconds: [15,23],
    arrivalDelaySeconds: [0.2,1.25],
    height: [3.5,4.95],
    opacity: [0.78,0.89],
    fadeFraction: 0.12,
    railFootInset: 0.45,
    laneDepth: 0.35,
    bobPixels: [1,2],
    bobReferenceHeight: 810,
    stepsPerSecond: [2.0,2.75],
    leanDegrees: [3,5],
    palette: ["#6b8077","#967a65","#b59a76","#626b77","#8a856e"],
    umbrellas: ["#d0b476","#b38764","#87988b"]
  },
  framesPerSecond: 30,
  maxPixelRatio: 1.5
};

(() => {
  const config = MARKET_AMBIENT_CONFIG;
  const random = ([min,max]) => min + Math.random() * (max - min);
  const pick = values => values[Math.floor(Math.random() * values.length)];
  const smoothstep = n => {
    const t = Math.max(0,Math.min(1,n));
    return t * t * (3 - 2 * t);
  };
  const inset = (percent, size) => percent * size / 100;

  function backgroundOffset(value, remaining) {
    if (value.endsWith("%")) return remaining * parseFloat(value) / 100;
    if (value.endsWith("px")) return parseFloat(value);
    return 0;
  }

  function makeSteamBrush() {
    const brush = document.createElement("canvas");
    brush.width = brush.height = 96;
    const ctx = brush.getContext("2d");
    const gradient = ctx.createRadialGradient(48,48,2,48,48,47);
    gradient.addColorStop(0,"rgba(255,242,216,0.95)");
    gradient.addColorStop(.24,"rgba(255,244,221,0.72)");
    gradient.addColorStop(.58,"rgba(255,242,218,0.30)");
    gradient.addColorStop(1,"rgba(251,236,207,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,96,96);
    return brush;
  }

  function drawSteam(ctx, brush, particles, elapsed, width, height) {
    const {steam} = config;
    const originX = inset(config.STEAM_ORIGIN_X,width);
    const originY = inset(config.STEAM_ORIGIN_Y,height);
    for (const particle of particles) {
      const progress = (particle.phase + elapsed * config.STEAM_DRIFT_SPEED * particle.speed) % 1;
      const curl = Math.sin(progress * 9 + particle.offset) * steam.curl * progress;
      const x = originX + inset(steam.rightDrift * progress * particle.wind + curl,width);
      const y = originY - inset(steam.rise * progress,height);
      const radius = inset(steam.radius[0] + (steam.radius[1] - steam.radius[0]) * progress,height) * particle.size;
      ctx.globalAlpha = config.STEAM_OPACITY * smoothstep(progress / .16) * (1 - smoothstep((progress - .32) / .68));
      ctx.drawImage(brush,x - radius,y - radius * 1.23,radius * 2,radius * 2.46);
    }
    ctx.globalAlpha = 1;
  }

  function makeBridge(width, height) {
    const point = ({x,y}) => ({x:inset(x,width), y:inset(y,height)});
    const start = point(config.bridge.start);
    const peak = point(config.bridge.peak);
    const end = point(config.bridge.end);
    const control = {
      x:2 * peak.x - (start.x + end.x) / 2,
      y:2 * peak.y - (start.y + end.y) / 2
    };
    return {start,peak,end,control,rail:config.bridge.railTop.map(([x,y]) => point({x,y}))};
  }

  function walkerAt({start,control,end}, t) {
    const u = 1 - t;
    return {
      x:u * u * start.x + 2 * u * t * control.x + t * t * end.x,
      y:u * u * start.y + 2 * u * t * control.y + t * t * end.y
    };
  }

  function railHeightAt(rail, x) {
    for (let index = 1; index < rail.length; index++) {
      const right = rail[index];
      if (x > right.x) continue;
      const left = rail[index - 1];
      const t = Math.max(0,(x - left.x) / (right.x - left.x));
      return left.y + (right.y - left.y) * t;
    }
    return rail.at(-1)?.y ?? -Infinity;
  }

  function newWalker(direction, progress) {
    const {bridge} = config;
    return {
      direction,progress,
      speed:1 / random(bridge.crossingSeconds),
      coat:pick(bridge.palette),
      umbrella:pick(bridge.umbrellas),
      type:pick(["umbrella","bundle","porter","robe","tunic"]),
      height:random(bridge.height),
      opacity:random(bridge.opacity),
      stepPhase:Math.random() * Math.PI * 2,
      steps:random(bridge.stepsPerSecond),
      bob:random(bridge.bobPixels),
      lean:random(bridge.leanDegrees) * Math.PI / 180
    };
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function line(ctx, fromX, fromY, toX, toY, color, width) {
    ctx.beginPath();
    ctx.moveTo(fromX,fromY);
    ctx.lineTo(toX,toY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawWalker(ctx, walker, stride) {
    const ink = "#625548";
    const lightCloth = "#cfb89c";
    const shortCoat = walker.type === "tunic" || walker.type === "porter";
    const hem = shortCoat ? -.30 : -.14;
    ctx.lineCap = "round";
    line(ctx,-.055,-.33,-.09 - stride * .10,-.045,"#6c655b",.065);
    line(ctx,.065,-.34,.085 + stride * .12,-.035,ink,.07);
    line(ctx,-.09 - stride * .10,-.045,-.042 - stride * .10,-.042,ink,.045);
    line(ctx,.085 + stride * .12,-.035,.136 + stride * .12,-.034,ink,.045);

    if (walker.type === "bundle") ellipse(ctx,-.15,-.51,.095,.12,"#9b876b");
    ctx.beginPath();
    ctx.moveTo(-.075,-.77);
    ctx.quadraticCurveTo(-.16,-.72,-.14,-.55);
    ctx.lineTo(-.15 + stride * .02,hem);
    ctx.quadraticCurveTo(-.036,hem + .035,.118,hem);
    ctx.lineTo(.095,-.54);
    ctx.quadraticCurveTo(.16,-.63,.085,-.75);
    ctx.closePath();
    ctx.fillStyle = walker.coat;
    ctx.fill();
    ctx.strokeStyle = "#796758";
    ctx.lineWidth = .012;
    ctx.stroke();
    line(ctx,-.045,-.74,.06,-.60,lightCloth,.028);
    line(ctx,-.11,-.54,.092,-.55,ink,.021);
    const arm = walker.type === "umbrella" || walker.type === "porter" ? .15 : .122 + stride * .024;
    line(ctx,.104,-.677,arm,-.51,walker.coat,.066);

    ellipse(ctx,.034,-.852,.061,.078,"#c3a88a");
    ellipse(ctx,.009,-.90,.071,.052,ink);
    ellipse(ctx,-.027,-.944,.036,.028,ink);

    if (walker.type === "umbrella") {
      line(ctx,.155,-.49,.23,-.982,ink,.022);
      ctx.beginPath();
      ctx.moveTo(-.16,-.995);
      ctx.quadraticCurveTo(.185,-1.235,.46,-1.02);
      ctx.quadraticCurveTo(.17,-.972,-.16,-.995);
      ctx.fillStyle = walker.umbrella;
      ctx.fill();
      ctx.strokeStyle = "#82725a";
      ctx.lineWidth = .014;
      ctx.stroke();
      line(ctx,.189,-1.104,.239,-.997,"#9c8868",.012);
      line(ctx,.189,-1.104,-.003,-.991,"#9c8868",.012);
    } else if (walker.type === "porter") {
      line(ctx,-.32,-.66,.37,-.60,"#82694e",.032);
      for (const [x,y] of [[-.30,-.66],[.35,-.60]]) {
        line(ctx,x,y,x,-.40,ink,.012);
        line(ctx,x,-.49,x - .065,-.37,ink,.01);
        line(ctx,x,-.49,x + .066,-.37,ink,.01);
        ctx.beginPath();
        ctx.moveTo(x - .086,-.40);
        ctx.lineTo(x + .086,-.40);
        ctx.lineTo(x + .061,-.282);
        ctx.lineTo(x - .056,-.282);
        ctx.closePath();
        ctx.fillStyle = "#a18a6b";
        ctx.fill();
        line(ctx,x - .074,-.364,x + .074,-.364,"#7e654d",.012);
      }
    } else if (walker.type === "bundle") {
      line(ctx,-.042,-.712,.066,-.54,"#a08a68",.025);
    }
  }

  function drawBridge(ctx, walkers, curve, seconds, width, height) {
    const {bridge} = config;
    const {rail} = curve;
    ctx.save();
    if (rail.length) {
      // The existing rail shows through the clipped lower legs.
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(width,0);
      for (let index = rail.length - 1; index >= 0; index--) {
        ctx.lineTo(rail[index].x,rail[index].y);
      }
      ctx.lineTo(0,rail[0].y);
      ctx.closePath();
      ctx.clip();
    }

    for (let index = 0; index < walkers.length; index++) {
      let walker = walkers[index];
      walker.progress += walker.speed * seconds;
      walker.stepPhase += walker.steps * seconds * 2 * Math.PI;
      if (walker.progress >= 1) {
        const next = newWalker(walker.direction,0);
        next.progress = -random(bridge.arrivalDelaySeconds) * next.speed;
        walkers[index] = next;
        walker = next;
      }
      if (walker.progress <= 0) continue;
      const t = walker.direction > 0 ? walker.progress : 1 - walker.progress;
      const position = walkerAt(curve,t);
      // Keep the contact point behind the painted rail where it rises above the fitted curve.
      const footY = Math.max(position.y,railHeightAt(rail,position.x) + inset(bridge.railFootInset,height));
      const fade = smoothstep(Math.min(t,1 - t) / bridge.fadeFraction);
      const stride = Math.sin(walker.stepPhase / 2);
      const bob = (1 - Math.cos(walker.stepPhase)) / 2 * walker.bob * height / bridge.bobReferenceHeight;
      const size = inset(walker.height,height) * (walker.type === "umbrella" ? .89 : 1);
      ctx.save();
      ctx.globalAlpha = walker.opacity * fade;
      ctx.translate(position.x,footY - bob + inset(walker.direction * bridge.laneDepth,height));
      ctx.scale(walker.direction * size,size);
      ctx.rotate(walker.lean);
      drawWalker(ctx,walker,stride);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawDebug(ctx, curve, width, height) {
    const {start,peak,end,control} = curve;
    const unit = height / 810;
    ctx.strokeStyle = "rgba(166,31,26,.72)";
    ctx.lineWidth = unit * 1.4;
    ctx.beginPath();
    ctx.moveTo(start.x,start.y);
    ctx.quadraticCurveTo(control.x,control.y,end.x,end.y);
    ctx.stroke();
    for (const point of [start,peak,end]) ellipse(ctx,point.x,point.y,unit * 3.5,unit * 3.5,"#a32a22");

    const x = inset(config.STEAM_ORIGIN_X,width);
    const y = inset(config.STEAM_ORIGIN_Y,height);
    const reach = unit * 7;
    line(ctx,x - reach,y,x + reach,y,"#a32a22",unit * 2);
    line(ctx,x,y - reach,x,y + reach,"#a32a22",unit * 2);
  }

  Game.mountMarketAmbient = (world, background) => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.className = "market-ambient";
    canvas.setAttribute("aria-hidden","true");
    world.prepend(canvas);

    const image = new Image();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const particles = Array.from({length:config.STEAM_PARTICLE_COUNT},(_,index) => ({
      phase:(index + Math.random()) / config.STEAM_PARTICLE_COUNT,
      speed:random([.86,1.14]), wind:random([.8,1.2]), size:random([.82,1.15]), offset:Math.random() * Math.PI
    }));
    const steamBrush = particles.length ? makeSteamBrush() : null;
    const walkerCount = config.SHOW_AMBIENT_PEDESTRIANS ? config.bridge.pedestrianCount : 0;
    const perDirection = Math.ceil(walkerCount / 2);
    const walkers = Array.from({length:walkerCount},(_,index) =>
      newWalker(index % 2 ? -1 : 1,(Math.floor(index / 2) + random([.12,.72])) / perDirection));
    // Two travelers begin near each other, then their different speeds spread them out.
    if (walkerCount > 4) walkers[4].progress = walkers[2].progress + .04;
    let frameId;
    let lastTime;
    let elapsed = 0;
    let layout;
    let curve;

    function draw(time) {
      if (!layout) return;
      if (lastTime === undefined || time - lastTime >= 1000 / config.framesPerSecond - 2) {
        const seconds = lastTime === undefined ? 0 : Math.min((time - lastTime) / 1000,.1);
        lastTime = time;
        elapsed += seconds;
        const {scaleX,scaleY,x,y,width,height} = layout;
        ctx.resetTransform();
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.setTransform(scaleX,0,0,scaleY,x,y);
        if (walkers.length) drawBridge(ctx,walkers,curve,seconds,width,height);
        if (steamBrush) drawSteam(ctx,steamBrush,particles,elapsed,width,height);
        if (config.AMBIENT_DEBUG_MODE) drawDebug(ctx,curve,width,height);
      }
      if (!motion.matches) frameId = requestAnimationFrame(draw);
    }

    function resize() {
      if (!image.naturalWidth || !world.clientWidth || !world.clientHeight) return;
      const {naturalWidth:width,naturalHeight:height} = image;
      const {width:boxWidth,height:boxHeight} = world.getBoundingClientRect();
      const style = getComputedStyle(world);
      const fit = style.backgroundSize === "contain" ? Math.min : Math.max;
      const fitted = fit(boxWidth / width,boxHeight / height);
      const ratio = Math.min(window.devicePixelRatio || 1,config.maxPixelRatio);
      canvas.width = Math.round(boxWidth * ratio);
      canvas.height = Math.round(boxHeight * ratio);
      const ratioX = canvas.width / boxWidth;
      const ratioY = canvas.height / boxHeight;
      layout = {
        width,height,scaleX:fitted * ratioX,scaleY:fitted * ratioY,
        x:backgroundOffset(style.backgroundPositionX,boxWidth - width * fitted) * ratioX,
        y:backgroundOffset(style.backgroundPositionY,boxHeight - height * fitted) * ratioY
      };
      curve = makeBridge(width,height);
      cancelAnimationFrame(frameId);
      lastTime = undefined;
      draw(performance.now());
    }

    const observer = new ResizeObserver(resize);
    observer.observe(world);
    motion.addEventListener("change",resize);
    image.onload = resize;
    image.src = background;

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      motion.removeEventListener("change",resize);
      image.onload = null;
      canvas.remove();
    };
  };
})();
