(() => {
  // Percent bounds include both the building and the original printed label.
  const places = {
    shop:   ['食店', 9, 55, 24, 37],
    market: ['街市', 5, 10, 35, 32],
    bridge: ['虹桥', 37, 39, 29, 24],
    tea:    ['茶棚', 69, 24, 26, 37]
  };
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:12vh;z-index:12}
    :host([hidden]){display:none}
    button{font:18px var(--game-font);cursor:pointer;color:#482916;background:#eed8b1;
      border:3px double #85613e;padding:.4em .8em;box-shadow:0 2px 8px #24130850}
    dialog{padding:0;border:0;background:transparent;overflow:visible;width:min(94vw,130dvh,1040px)}
    dialog::backdrop{background:#201609a8}
    img{display:block;width:100%;filter:drop-shadow(0 8px 12px #16090066)}
    dialog button{position:absolute;right:4%;top:5%;border-radius:50%;padding:0;
      color:#fff2d9;background:#8c3122;width:36px;height:36px;font:24px serif}
    nav button{border:0;border-radius:12%;padding:0;background:transparent;box-shadow:none}
    nav button:hover,nav button:focus-visible{background:#ffe6a833;outline:2px solid #8e3420}
    nav button[aria-current]::after{content:'';position:absolute;left:50%;bottom:0;
      transform:translateX(-50%);width:27%;height:clamp(2px,.4vw,5px);
      background:#a12f1e;border-radius:50%}
  </style>
  <button aria-haspopup="dialog">汴京舆图</button>
  <dialog aria-label="汴京舆图">
    <img src="src/bianjing.png" alt="汴河两岸四景">
    <nav aria-label="选择目的地"></nav>
    <button aria-label="收卷">×</button>
  </dialog>`;
  const dialog = root.querySelector('dialog');
  const nav = root.querySelector('nav');
  const buttons = Game.route.map((key, i) => {
    const [name,left,top,width,height] = places[key];
    const button = document.createElement('button');
    button.setAttribute('aria-label', name);
    button.style.cssText = 'left:'+left+'%;top:'+top+'%;width:'+width+'%;height:'+height+'%';
    button.onclick = () => {
      dialog.close();
      Game.goToScene(i);
    };
    nav.append(button);
    return button;
  });
  Object.defineProperty(Game, 'mapOpen', {get: () => dialog.open});
  root.querySelector('button').onclick = () => {
    buttons.forEach((button,i) => {
      if (Game.state.location === i) button.setAttribute('aria-current','location');
      else button.removeAttribute('aria-current');
    });
    dialog.showModal();
    buttons[Game.state.location].focus({preventScroll:true});
  };
  root.querySelector('dialog > button').onclick = () => dialog.close();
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
