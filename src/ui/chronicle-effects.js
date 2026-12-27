(() => {
  const effects = {flightMs:890,trailCount:4,trailSpacing:.047,rippleMs:590,bounceMs:480,bannerMs:2850,sweepMs:1200};
  const book = document.querySelector("#book");
  const counter = document.querySelector("#book-count");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = document.createElement("div");
  layer.className = "chronicle-effects";
  layer.dataset.rvIgnore = "";
  let banner;
  let bannerTimer;
  let bounce;
  let counterBounce;

  function mount() {
    if (layer.isConnected) return;
    document.body.append(layer);
    if (layer.showPopover) {
      // Manual popovers sit above an already-open native dialogue in onClick mode.
      layer.setAttribute("popover","manual");
      try {
        layer.showPopover();
      } catch {
        layer.removeAttribute("popover");
      }
    }
  }

  function remove(node) {
    node.remove();
    if (!layer.childElementCount) layer.remove();
  }

  function effect(className) {
    mount();
    const node = document.createElement("div");
    node.className = className;
    layer.append(node);
    return node;
  }

  function point(origin) {
    if (origin?.getBoundingClientRect) {
      const {left,top,width,height} = origin.getBoundingClientRect();
      if (width && height) return {x:left + width / 2,y:top + height / 2};
      return null;
    }
    const x = origin?.clientX ?? origin?.x;
    const y = origin?.clientY ?? origin?.y;
    return Number.isFinite(x) && Number.isFinite(y) ? {x,y} : null;
  }

  function bezier(start,end,t) {
    const dx = end.x - start.x;
    const lift = Math.min(110,Math.max(28,Math.hypot(dx,end.y - start.y) * .18));
    const c1 = {x:start.x + dx * .22,y:Math.max(8,start.y - lift)};
    const c2 = {x:end.x - dx * .16,y:Math.max(8,end.y - lift * .85)};
    const u = 1 - t;
    return {
      x:u ** 3 * start.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * end.x,
      y:u ** 3 * start.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * end.y
    };
  }

  Game.flyToChronicle = (origin,arrive) => {
    const first = point(origin);
    const last = point(counter) ?? point(book);
    if (!first || !last || motion.matches) {
      arrive();
      return;
    }
    const flight = effect("chronicle-flight");
    flight.setAttribute("aria-hidden","true");
    const particles = Array.from({length:effects.trailCount + 1},(_,index) => {
      const node = document.createElement("i");
      node.className = index ? "chronicle-spark" : "chronicle-light";
      flight.append(node);
      return node;
    });
    const began = performance.now();
    function draw(now) {
      const time = Math.min(1,Math.max(0,(now - began) / effects.flightMs));
      if (time >= 1 || motion.matches) {
        remove(flight);
        arrive();
        return;
      }
      const progress = time * time * (3 - 2 * time);
      const start = point(origin) ?? first;
      const end = point(counter) ?? point(book) ?? last;
      particles.forEach((node,index) => {
        const offset = Math.max(0,progress - index * effects.trailSpacing);
        const {x,y} = bezier(start,end,offset);
        const scale = (index ? 1 - index * .11 : 1) * (1 - .4 * time ** 4);
        node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${scale})`;
        node.style.opacity = index ? Math.min(1,time * 7) * (1 - index * .17) * (1 - time ** 4) : 1;
      });
      requestAnimationFrame(draw);
    }
    draw(began);
  };

  Game.showChronicleArrival = (title,complete = false) => {
    if (!motion.matches) {
      const center = point(book);
      if (center) {
        const ring = effect("chronicle-ripple");
        ring.setAttribute("aria-hidden","true");
        ring.style.left = center.x + "px";
        ring.style.top = center.y + "px";
        ring.style.width = book.offsetWidth * .74 + "px";
        ring.animate([
          {scale:.55,opacity:.85},{scale:1.45,opacity:0}
        ],{duration:effects.rippleMs,easing:"ease-out"}).onfinish = () => remove(ring);
      }
      bounce?.cancel();
      const style = getComputedStyle(book);
      const rest = {scale:1,borderColor:style.borderColor,boxShadow:style.boxShadow};
      bounce = book.animate([rest,{
        offset:.37,scale:1.09,borderColor:"#D8A74D",boxShadow:"0 0 13px #E2B35A80"
      },rest],{duration:effects.bounceMs,easing:"ease-in-out"});
      counterBounce?.cancel();
      counterBounce = counter.animate([
        {translate:"0 2px",scale:.88,opacity:.65},{translate:"0 -2px",scale:1.12},{translate:"0 0",scale:1,opacity:1}
      ],{duration:effects.bounceMs,easing:"ease-out"});
      if (complete) {
        const sweep = document.createElement("i");
        sweep.className = "chronicle-complete-sweep";
        sweep.setAttribute("aria-hidden","true");
        book.append(sweep);
        const animation = sweep.animate([
          {backgroundPosition:"100% 0",opacity:.15},
          {offset:.45,opacity:.9},
          {backgroundPosition:"0% 0",opacity:0}
        ],{delay:effects.bounceMs,duration:effects.sweepMs,easing:"ease-in-out"});
        animation.onfinish = () => sweep.remove();
      }
    }

    clearTimeout(bannerTimer);
    if (banner) remove(banner);
    banner = effect("chronicle-banner");
    banner.setAttribute("role","status");
    banner.style.top = Math.max(16,book.getBoundingClientRect().bottom + 12) + "px";
    banner.textContent = "已收录新见闻 · " + title + (complete ? "（汴京见闻录已全数收录）" : "");
    if (!motion.matches) {
      banner.animate([
        {opacity:0,translate:"0 -5px"},{offset:.085,opacity:1,translate:"0 0"},
        {offset:.91,opacity:1,translate:"0 0"},{opacity:0,translate:"0 -3px"}
      ],{duration:effects.bannerMs,easing:"ease-in-out",fill:"forwards"});
    }
    bannerTimer = setTimeout(() => {
      remove(banner);
      banner = null;
    },effects.bannerMs);
  };
})();
