// UI percussion has its own context so the music switch never interrupts a knock.
(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const selector = 'button,a[href],summary,input,select,[role="button"],[role="menuitem"],[role="tab"],[data-piece],[data-target],.speech .bubble.continue,.hunt-viewport,#actors,#box3d-canvas';
  let ctx, output, noise, resuming, pending, timer, gesture;
  let interacted = false, lastSound = -Infinity;

  function init() {
    ctx = new Audio();
    output = ctx.createGain();
    output.gain.value = .18;
    output.connect(ctx.destination);
    noise = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.010),ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = 2*Math.random()-1;
  }

  function strike(variant) {
    const now = ctx.currentTime;
    const detune = .96 + Math.random()*.08;
    const stamp = variant === "stamp";
    function voice(node, duration, level, filter) {
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0,now);
      envelope.gain.linearRampToValueAtTime(level,now+.0015);
      envelope.gain.exponentialRampToValueAtTime(.00001,now+duration);
      if (filter) node.connect(filter).connect(envelope);
      else node.connect(envelope);
      envelope.connect(output);
      node.onended = () => { node.disconnect(); filter?.disconnect(); envelope.disconnect(); };
      node.start(now);
      node.stop(now+duration);
    }
    function resonator(from,to,duration,level,type) {
      const tone = ctx.createOscillator();
      tone.type = type;
      tone.frequency.setValueAtTime(from*detune,now);
      tone.frequency.exponentialRampToValueAtTime(to*detune,now+duration);
      voice(tone,duration,level);
    }
    resonator(stamp ? 230 : 360, stamp ? 105 : 170, stamp ? .095 : .055, .55, "sine");
    resonator(stamp ? 585 : 780, stamp ? 310 : 440, stamp ? .038 : .028, .22, "triangle");
    const surface = ctx.createBufferSource();
    surface.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1200*detune;
    band.Q.value = 3.2;
    voice(surface,.010,.18,band);
  }

  async function flush() {
    try {
      if (resuming) await resuming;
      const variant = pending;
      pending = undefined;
      if (variant && ctx.state === "running" && performance.now()-lastSound >= 40) {
        strike(variant);
        lastSound = performance.now();
      }
    } catch { pending = undefined; }
  }

  Game.playWoodClick = (variant = "tap") => {
    if (!Audio || !interacted || document.hidden) return;
    if (pending !== "stamp") pending = variant;
    // Resume inside the activating gesture. The pending tap yields to a stamp
    // requested by the control's own handler later in the same event.
    try {
      if (!ctx) init();
      if (ctx.state !== "running" && !resuming) {
        resuming = ctx.resume().catch(() => {}).finally(() => { resuming = undefined; });
      }
    } catch { pending = undefined; return; }
    clearTimeout(timer);
    timer = setTimeout(flush,0);
  };

  document.addEventListener("pointerdown",event => {
    if (!event.isTrusted || !event.isPrimary || event.button !== 0) return;
    interacted = true;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  },true);
  function track(event) {
    if (gesture?.id === event.pointerId &&
        Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>=6) gesture.moved = true;
  }
  document.addEventListener("pointermove",track,{capture:true,passive:true});
  document.addEventListener("pointerup",track,true);
  document.addEventListener("pointercancel",event => {
    if (gesture?.id === event.pointerId) gesture.moved = true;
  },true);
  document.addEventListener("keydown",event => {
    if (!event.isTrusted) return;
    interacted = true;
    if (!event.repeat && ["Enter"," ","e","E"].includes(event.key) &&
        event.target.closest("dialog.speech") && !event.target.closest("button")) Game.playWoodClick();
  },true);
  document.addEventListener("click",event => {
    if (!event.isTrusted || event.button !== 0 || (event.detail && gesture?.moved)) return;
    interacted = true;
    const element = event.target.closest?.(selector);
    if (!element || element.matches(':disabled,[aria-disabled="true"]')) return;
    Game.playWoodClick();
  },true);
})();
