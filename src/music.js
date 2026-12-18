(() => {
  const button = document.querySelector("#music");
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    button.hidden = true;
    return;
  }

  // Native modal dialogs make all controls outside the dialog inert.
  const dialog = document.querySelector("dialog");
  new MutationObserver(() => {
    const host = dialog.open ? dialog : document.body;
    if (button.parentNode !== host) host.append(button);
  }).observe(dialog, {attributes:true, attributeFilter:["open"], childList:true});

  // D pentatonic. Each digit is a scale index, each space an eighth rest.
  const pitches = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  const melody = [
    "  234 3 ", "2 1 0   ", "1 23  1 ", "3     34",
    "5  4 32 ", "1 2 3   ", "4 35  4 ", "2     23",
    "5  67 6 ", "5 4 3  2", "4  53 1 ", "2     34",
    "6 5  43 ", "2  31   ", "3 21  1 ", "0       "
  ];
  const bass = [0,4,1,3, 0,2,4,3, 0,3,4,2, 1,4,3,0];
  const step = 30 / 76;
  let ctx, output, timer, next, tick = 0, enabled = true;

  function pluck(index, octave, time, volume, length) {
    const frequency = 293.665 * 2 ** (octave + pitches[index] / 12);
    // Upper partials decay faster than the fundamental.
    [1, .28, .095].forEach((level, i) => {
      const tone = ctx.createOscillator();
      const envelope = ctx.createGain();
      const end = time + length / (1 + i * .85);
      tone.frequency.value = frequency * (i + 1);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(volume * level, time + .012);
      envelope.gain.exponentialRampToValueAtTime(.00001, end);
      tone.connect(envelope).connect(output);
      tone.start(time);
      tone.stop(end);
    });
  }

  function schedule() {
    if (ctx.state !== "running") return;
    if (next < ctx.currentTime) next = ctx.currentTime + .03;
    while (next < ctx.currentTime + .3) {
      const bar = Math.floor(tick / 8);
      const slot = tick % 8;
      const note = melody[bar][slot];
      if (slot === 0) pluck(bass[bar], -2, next, .095, 3.6);
      if (slot === 3 || slot === 6)
        pluck(bass[bar] + (slot === 3 ? 3 : 0), -1, next, .045, 2);
      if (note !== " ") pluck(Number(note), 0, next + .015, slot % 2 ? .072 : .103, 2.45);
      next += step;
      tick = (tick + 1) % (8 * melody.length);
    }
  }

  function play() {
    if (!enabled || document.hidden || (ctx?.state === "running" && timer)) return;
    if (!ctx) {
      ctx = new Audio();
      output = ctx.createGain();
      output.connect(ctx.destination);
      const echo = ctx.createDelay();
      const wet = ctx.createGain();
      echo.delayTime.value = step * 1.5;
      wet.gain.value = .16;
      output.connect(echo).connect(wet).connect(ctx.destination);
      next = ctx.currentTime + .05;
    }
    ctx.resume().catch(() => {});
    if (!timer) {
      schedule();
      timer = setInterval(schedule, 100);
    }
  }

  function sync() {
    if (enabled && !document.hidden) return play();
    clearInterval(timer);
    timer = null;
    ctx?.suspend();
  }

  button.onclick = () => {
    enabled = !enabled;
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "关闭背景音乐" : "开启背景音乐";
    sync();
  };
  function unlock(event) {
    if (!button.contains(event.target)) play();
  }
  for (const event of ["pointerdown", "keydown", "click"])
    document.addEventListener(event, unlock, true);
  document.addEventListener("visibilitychange", sync);
  play();
})();
