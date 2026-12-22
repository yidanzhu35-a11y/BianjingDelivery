(() => {
  const SVG = "http://www.w3.org/2000/svg";
  // The viewBox is this wide, with its height derived from the loaded background.
  const imageUnits = 1000;
  const horizontal = percent => parseFloat(percent) * imageUnits / 100;
  const random = ([min,max]) => min + Math.random() * (max - min);
  const smooth = progress => {
    const t = Math.min(1,Math.max(0,progress));
    return t * t * (3 - 2 * t);
  };

  function attributes(el, values) {
    for (const [key,value] of Object.entries(values)) el.setAttribute(key,value);
    return el;
  }

  function element(tag,parent,values = {}) {
    const node = attributes(document.createElementNS(SVG,tag),values);
    parent?.append(node);
    return node;
  }

  function backgroundOffset(position, remaining) {
    if (position.endsWith("%")) return remaining * parseFloat(position) / 100;
    if (position.endsWith("px")) return parseFloat(position);
    return 0;
  }

  function rectPath({x,y,width,height}, vertical) {
    return `M${horizontal(x)} ${vertical(y)}h${horizontal(width)}v${vertical(height)}h${-horizontal(width)}z`;
  }

  function polygonPath(points, vertical) {
    return "M" + points.map(([x,y]) => `${horizontal(x)},${vertical(y)}`).join("L") + "Z";
  }

  function insidePolygon({x,y}, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax,ay] = points[i];
      const [bx,by] = points[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  function crosshair(parent,x,y) {
    const size = 5;
    element("path",parent,{d:`M${x-size} ${y}h${2*size}M${x} ${y-size}v${2*size}`});
  }

  function nextWhisperLine(lines, previous) {
    const skipPrevious = previous >= 0 && lines.length > 1;
    const candidate = Math.floor(Math.random() * (lines.length - Number(skipPrevious)));
    return skipPrevious && candidate >= previous ? candidate + 1 : candidate;
  }

  function randomWaterPoint(water) {
    const sample = () => ({
      x:water.bounds.x + Math.random() * water.bounds.width,
      y:water.bounds.y + Math.random() * water.bounds.height
    });
    for (let attempt = 0; attempt < 12; attempt++) {
      const point = sample();
      const hidden = water.exclusions.some(box => point.x >= box.x && point.x <= box.x + box.width &&
        point.y >= box.y && point.y <= box.y + box.height);
      if (!hidden && !water.cutouts?.some(polygon => insidePolygon(point,polygon))) return point;
    }
    return sample();
  }

  Game.mountBoatAmbient = (world, background, config) => {
    const {sound,whisper,water,waterline,clipId} = config;
    const overlay = document.createElement("div");
    overlay.className = "hongqiao-ambient";
    if (config.overlayClass) overlay.classList.add(config.overlayClass);
    overlay.setAttribute("aria-hidden","true");
    overlay.setAttribute("data-rv-ignore","");
    const plane = document.createElement("div");
    plane.className = "hongqiao-image-plane";
    overlay.append(plane);
    const svg = element("svg",plane);
    world.prepend(overlay);

    const clip = element("clipPath",element("defs",svg),{id:clipId});
    const mask = element("path",clip,{"clip-rule":"evenodd"});
    const waves = element("g",svg,{
      "clip-path":`url(#${clipId})`,fill:"none",stroke:water.color,
      "stroke-width":water.stroke,"stroke-linecap":"round"
    });
    const wakes = Array.from({length:water.wake.count},(_,index) => ({
      node:element("path",waves,{class:"hongqiao-wake"}),
      place:(index + .5) / water.wake.count,
      phase:Math.random(), cycle:random(water.wake.cycle), length:random(water.wake.length)
    }));
    const glints = Array.from({length:water.glint.count},() => ({
      node:element("line",waves,{class:"hongqiao-glint"}),
      ...randomWaterPoint(water), phase:Math.random() * Math.PI * 2, cycle:random(water.glint.cycle),
      length:random(water.glint.length), opacity:random(water.glint.opacity)
    }));
    const rings = Array.from({length:sound.count},() => element("circle",svg,{
      class:"hongqiao-sound-ring",fill:"none",stroke:sound.color,"stroke-width":sound.stroke,opacity:0
    }));
    const words = element("text",svg,{
      class:"hongqiao-whisper","text-anchor":"middle","font-size":whisper.fontSize,opacity:0
    });
    const debug = element("g",svg,{
      class:"hongqiao-debug",fill:"none",stroke:"#b22d29","stroke-width":1.25,opacity:.78
    });
    const image = new Image();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const dialog = document.querySelector("dialog");
    let height;
    let frame;
    let last;
    let elapsed = 0;
    let near = false;
    let reading = false;
    let ringAt = -Infinity;
    let nextRing = sound.firstDelay;
    let whisperAt = -Infinity;
    let nextWhisper = random(whisper.interval);
    let lastWhisper = -1;
    const vertical = percent => parseFloat(percent) * height / 100;

    function drawWater() {
      const start = horizontal(waterline.x[0]);
      const end = horizontal(waterline.x[1]);
      for (const wake of wakes) {
        const p = (elapsed / wake.cycle + wake.phase) % 1;
        const x = start + (end - start) * wake.place + horizontal(water.wake.driftX) * p;
        const y = vertical(waterline.y) + vertical(water.wake.driftY) * p;
        const half = wake.length * (.26 + p * .67);
        attributes(wake.node,{
          d:`M${x-half} ${y}Q${x} ${y - water.wake.arc} ${x+half} ${y}`,
          opacity:water.wake.opacity * Math.sin(p * Math.PI)
        });
      }
      for (const glint of glints) {
        const phase = elapsed / glint.cycle * 2 * Math.PI + glint.phase;
        const x = horizontal(glint.x) + Math.sin(phase) * horizontal(water.glint.driftX);
        const y = vertical(glint.y);
        attributes(glint.node,{
          x1:x-glint.length/2,x2:x+glint.length/2,y1:y,y2:y,
          opacity:water.glint.opacity[0] + (glint.opacity - water.glint.opacity[0]) * (1 + Math.cos(phase)) / 2
        });
      }
    }

    function drawSound() {
      const withinReach = Boolean(world.querySelector(config.nearSelector));
      if (withinReach !== near) {
        near = withinReach;
        nextRing = near ? Math.min(nextRing,elapsed + sound.nearFirstDelay) : elapsed + random(sound.interval);
      }
      if (elapsed >= nextRing) {
        ringAt = elapsed;
        nextRing = elapsed + random(near ? sound.nearInterval : sound.interval);
      }
      rings.forEach((ring,index) => {
        const p = (elapsed - ringAt - index * sound.stagger) / sound.life;
        if (p < 0 || p >= 1) {
          ring.setAttribute("opacity",0);
          return;
        }
        attributes(ring,{
          r:sound.radius[0] + (sound.radius[1] - sound.radius[0]) * p,
          opacity:(near ? sound.nearOpacity : sound.opacity) * smooth(p/.08) * (1 - p) ** 1.3
        });
      });
    }

    function drawWhisper() {
      if (dialog.open || Game.mapOpen || config.isReading?.()) {
        reading = true;
        whisperAt = -Infinity;
        words.setAttribute("opacity",0);
        return;
      }
      if (reading) {
        reading = false;
        nextWhisper = elapsed + random(whisper.interval);
      }
      if (elapsed >= nextWhisper && whisper.lines.length && (config.canStartWhisper?.() ?? true)) {
        lastWhisper = nextWhisperLine(whisper.lines,lastWhisper);
        words.textContent = Game.formatDialogueText(whisper.lines[lastWhisper]);
        whisperAt = elapsed;
        nextWhisper = elapsed + random(whisper.interval);
      }
      const p = (elapsed - whisperAt) / whisper.life;
      if (p >= 1) {
        words.setAttribute("opacity",0);
        return;
      }
      attributes(words,{
        x:horizontal(config.whisperOrigin[0]) + horizontal(whisper.driftX) * p,
        y:vertical(config.whisperOrigin[1]) - vertical(whisper.riseY) * p,
        opacity:whisper.opacity * smooth(p / .2) * (1 - smooth((p - .58) / .42))
      });
    }

    function draw(time) {
      if (!height) return;
      if (last === undefined || time - last >= 1000 / config.framesPerSecond - 2) {
        if (last !== undefined) elapsed += Math.min((time - last) / 1000,.1);
        last = time;
        drawWater();
        if (!motion.matches) {
          drawSound();
          drawWhisper();
        } else {
          rings.forEach(ring => ring.setAttribute("opacity",0));
          words.setAttribute("opacity",0);
        }
      }
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!image.naturalWidth || !world.clientWidth || !world.clientHeight) return;
      const {width,height:boxHeight} = world.getBoundingClientRect();
      const style = getComputedStyle(world);
      const fit = style.backgroundSize === "contain" ? Math.min : Math.max;
      const scale = fit(width / image.naturalWidth,boxHeight / image.naturalHeight);
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      plane.style.width = imageWidth + "px";
      plane.style.height = imageHeight + "px";
      plane.style.left = backgroundOffset(style.backgroundPositionX,width - imageWidth) + "px";
      plane.style.top = backgroundOffset(style.backgroundPositionY,boxHeight - imageHeight) + "px";
      height = imageUnits * image.naturalHeight / image.naturalWidth;
      svg.setAttribute("viewBox",`0 0 ${imageUnits} ${height}`);
      const rectangles = [water.bounds,...water.exclusions].map(rect => rectPath(rect,vertical));
      const cutouts = (water.cutouts ?? []).map(points => polygonPath(points,vertical));
      mask.setAttribute("d",rectangles.concat(cutouts).join(" "));
      const cx = horizontal(config.soundOrigin[0]);
      const cy = vertical(config.soundOrigin[1]);
      rings.forEach(ring => attributes(ring,{cx,cy}));
      debug.replaceChildren();
      if (config.debug) {
        crosshair(debug,cx,cy);
        const y = vertical(waterline.y);
        element("line",debug,{
          x1:horizontal(waterline.x[0]),x2:horizontal(waterline.x[1]),y1:y,y2:y
        });
        element("path",debug,{d:mask.getAttribute("d"),"stroke-dasharray":"4 3"});
      }
      cancelAnimationFrame(frame);
      last = undefined;
      draw(performance.now());
    }

    const observer = new ResizeObserver(resize);
    observer.observe(world);
    motion.addEventListener("change",resize);
    image.onload = resize;
    image.src = background;
    return {
      whispering:() => !motion.matches && elapsed - whisperAt < whisper.life,
      dispose() {
        cancelAnimationFrame(frame);
        observer.disconnect();
        motion.removeEventListener("change",resize);
        image.onload = null;
        overlay.remove();
      }
    };
  };
})();
