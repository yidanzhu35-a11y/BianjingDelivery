(() => {
  // The painting is the untouched 2048×919 JPEG. These percentages locate the
  // arrow tips (not the labels), so the same overlay works at every map size.
  const places = {
    shop:   ['食店', 12.5, 66.4],
    market: ['街市', 34.1, 49.3],
    bridge: ['虹桥', 62.8, 17.4],
    tea:    ['茶舍', 88.5, 10.5]
  };
  const painting = 'src/qingming-map.jpeg';
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(10vh,env(safe-area-inset-bottom));z-index:12}
    :host([hidden]){display:none}
    *,*::before,*::after{box-sizing:border-box}
    button{cursor:pointer;font:inherit}
    .thumbnail{display:block;appearance:none;background:transparent;border:0;padding:0;
      box-shadow:none;width:min(clamp(94px,14vw,210px),34dvh);cursor:zoom-in;
      filter:drop-shadow(0 2px 4px #24130855)}
    .thumbnail:focus-visible{outline:2px solid #ffe5af;outline-offset:3px}
    dialog{padding:0;border:0;background:transparent;overflow:visible;
      width:min(94vw,185dvh,1040px);max-width:none;max-height:none;
      filter:drop-shadow(0 8px 12px #16090066)}
    dialog::backdrop{background:#201609a8}
    .map-frame{display:block;position:relative;width:100%;container-type:inline-size}
    /* Separate paper backing and curled rim. Keep the painting and hit areas intact. */
    .map-frame{isolation:isolate;--rim:clamp(3px,1.15cqw,12px)}
    .map-frame::before,.map-frame::after{content:"";position:absolute;pointer-events:none}
    .map-frame::before{inset:calc(-1 * var(--rim));z-index:-1;
      background:
        radial-gradient(ellipse at 2% 3%,#74431c99,transparent 15%),
        radial-gradient(ellipse at 95% 98%,#75411d99,transparent 19%),
        url("assets/ui/paper.webp") center/cover,#caa46f;
      background-blend-mode:multiply,multiply,soft-light,normal;
      box-shadow:inset 0 0 0 1px #71431f,inset 0 0 var(--rim) #653512bd;
      clip-path:polygon(0 1%,3% .3%,11% .7%,18% .2%,32% .8%,47% .3%,61% .6%,78% 0,94% .6%,99.7% .1%,100% 8%,99.7% 33%,100% 58%,99.6% 80%,100% 99%,96% 100%,78% 99.4%,62% 99.8%,42% 99.2%,23% 100%,9% 99.4%,.4% 100%,0 94%,.3% 67%,0 49%,.4% 19%)}
    .map-frame::after{inset:0;box-shadow:inset 0 0 var(--rim) #512e147a;
      background:
        linear-gradient(147deg,#ba8953 0%,#f2d8a5 42%,#926331 48%,#48240f70 50%,transparent 66%) left top/5% 6% no-repeat,
        linear-gradient(326deg,#ae7744,#f3d8a6 41%,#84542b 48%,#391f1066 50%,transparent 67%) right bottom/6% 8% no-repeat,
        linear-gradient(to right,#ffe7b980,transparent 1.1%,transparent 98.6%,#ffdfaa77),
        linear-gradient(#ffe2ab70,transparent 2%,transparent 97%,#ffdea064)}
    .positions{z-index:1}
    .painting{display:block;width:100%;height:auto;aspect-ratio:2048/919}
    .positions{position:absolute;inset:0;pointer-events:none}
    .map-pin{position:absolute;left:var(--x);
      top:max(var(--y),2em);transform:translate(-50%,-100%);
      display:flex;flex-direction:column;align-items:center;justify-content:flex-end;
      gap:.12em;white-space:nowrap;color:#352d25;
      font:normal clamp(12px,2.32cqw,28px)/1 "Planschrift Map",var(--game-font)}
    .pin-name{display:block;text-shadow:0 0 .12em #f3e7d0,0 0 .4em #f5d39a}
    .pin-arrow{display:block;width:.66em;height:.81em;flex:none;
      background:radial-gradient(ellipse at 28% 21%,#c76643 0,transparent 62%),
        linear-gradient(113deg,#b84429 0%,#a3422d 52%,#8b2c20 100%);
      clip-path:polygon(1% 4%,17% 2%,36% 8%,53% 4%,70% 1%,98% 3%,95% 15%,
        84% 34%,72% 54%,58% 79%,51% 100%,44% 85%,32% 58%,20% 39%,8% 19%);
      filter:drop-shadow(0 0 .04em #7d2c1a)
    }
    .thumbnail .map-pin{font-size:clamp(5px,4.2cqw,9px)}
    nav .map-pin{pointer-events:auto;appearance:none;border:0;background:transparent;
      padding:0 .35em;min-width:44px;min-height:44px;border-radius:4px}
    nav .map-pin:hover .pin-name,nav .map-pin:focus-visible .pin-name{
      color:#772b1d;text-shadow:0 0 .2em #fff2c8,0 0 .45em #f5d39a}
    nav .map-pin:hover .pin-arrow,nav .map-pin:focus-visible .pin-arrow{filter:brightness(1.16)}
    nav .map-pin:focus-visible{outline:2px solid #a3422d;outline-offset:2px}
    .map-close{position:absolute;right:0;top:0;transform:translate(20%,-65%);
      width:34px;height:34px;border:1px solid #b69a72;border-radius:50%;
      background:#f3e7d0;color:#352d25;font:24px/1 var(--game-font);
      box-shadow:0 2px 6px #24130850}
    .map-close:focus-visible{outline:2px solid #a3422d;outline-offset:2px}
    @media(max-width:480px){dialog{width:min(90vw,185dvh,1040px)}}
  </style>
  <button type="button" class="thumbnail" aria-haspopup="dialog" aria-label="放大汴京舆图">
    <span class="map-frame">
      <img class="painting" src="${painting}" alt="" width="2048" height="919" draggable="false">
      <span class="positions thumbnail-positions" aria-hidden="true"></span>
    </span>
  </button>
  <dialog aria-label="汴京舆图">
    <div class="map-frame">
      <img class="painting" src="${painting}" alt="清明上河图虹桥及汴河两岸原画" width="2048" height="919" draggable="false">
      <nav class="positions" aria-label="选择目的地"></nav>
    </div>
    <button type="button" class="map-close" aria-label="关闭地图">×</button>
  </dialog>`;
  const dialog = root.querySelector('dialog');
  const thumbnail = root.querySelector('.thumbnail');
  const nav = root.querySelector('nav');
  const thumbnailPositions = root.querySelector('.thumbnail-positions');

  function makePin(key, interactive) {
    const [name,x,y] = places[key];
    const pin = document.createElement(interactive ? 'button' : 'span');
    pin.className = 'map-pin';
    pin.style.setProperty('--x', x + '%');
    pin.style.setProperty('--y', y + '%');
    const label = document.createElement('span');
    label.className = 'pin-name';
    label.textContent = name;
    const arrow = document.createElement('span');
    arrow.className = 'pin-arrow';
    arrow.setAttribute('aria-hidden','true');
    pin.append(label, arrow);
    return pin;
  }

  const buttons = Game.route.map((key, i) => {
    thumbnailPositions.append(makePin(key, false));
    const button = makePin(key, true);
    button.type = 'button';
    button.dataset.scene = key;
    button.onclick = () => {
      dialog.close();
      Game.goToScene(i);
    };
    nav.append(button);
    return button;
  });
  Object.defineProperty(Game, 'mapOpen', {get: () => dialog.open});
  thumbnail.onclick = () => {
    buttons.forEach((button,i) => {
      if (Game.state.location === i) button.setAttribute('aria-current','location');
      else button.removeAttribute('aria-current');
    });
    dialog.showModal();
    buttons[Game.state.location]?.focus({preventScroll:true});
  };
  root.querySelector('.map-close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  function sync() {
    const hide = !document.querySelector('#cover').hidden ||
      !!document.querySelector('dialog[open], #box3d:not([hidden])');
    if (hide && dialog.open) dialog.close();
    if (host.hidden !== hide) host.hidden = hide;
  }
  new MutationObserver(sync).observe(document.body, {
    subtree:true, childList:true, attributes:true, attributeFilter:['open','hidden']
  });
  sync();
})();
