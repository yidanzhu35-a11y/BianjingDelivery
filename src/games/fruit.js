(() => {
  const stock = {梨:"pear",枣:"date",桃:"peach"};
  const orders = [
    {dish:"蒸梨枣", image:"steamed", needs:"梨枣", tip:"梨和枣同蒸，趁热送到茶摊。"},
    {dish:"蜜金桃", image:"honey", needs:"桃桃桃", tip:"桃肉用蜜糖煎渍，装进小罐带上船。"},
    {dish:"干梨肉", image:"slices", needs:"梨梨", tip:"梨肉切片晾干，路上也有梨香。"},
    {dish:"枣圈", image:"rings", needs:"枣枣", tip:"枣去核、切成圈，晒干了再收。"}
  ];
  const trays = [
    {fruit:"枣梨桃桃梨枣桃桃梨梨桃梨枣枣桃枣", counts:[3,2,1,1]},
    {fruit:"梨枣梨梨桃桃梨梨桃桃枣枣桃桃枣枣", counts:[1,2,2,2]},
    {fruit:"梨枣桃梨桃桃桃梨桃枣枣枣桃枣梨枣", counts:[2,2,1,2]}
  ];
  const neighbors = (a,b) => Math.abs(a%4-b%4) + Math.abs((a>>2)-(b>>2)) === 1;
  const bits = path => path.reduce((mask,i) => mask | (1<<i),0);

  // Enumerate legal paths once. A hint is only useful if the rest of the tray
  // can still be served. Branch on the first remaining cell to skip permutations.
  function plan(tray) {
    const paths = [];
    function extend(path, recipe, remaining) {
      if (!remaining) {
        paths.push({path,recipe,mask:bits(path)});
        return;
      }
      for (let i=0; i<tray.length; i++) {
        if (path.includes(i) || (path.length && !neighbors(path.at(-1),i))) continue;
        if (remaining.includes(tray[i])) extend([...path,i],recipe,remaining.replace(tray[i],""));
      }
    }
    orders.forEach(({needs},recipe) => extend([],recipe,needs));
    function solve(used, left) {
      if (used === 0xffff) return true;
      const first = (used+1) & ~used;
      return paths.find(({mask,recipe}) => {
        if (!(mask & first) || (mask & used) || !left[recipe]) return false;
        const next = left.slice();
        next[recipe]--;
        return solve(used | mask,next);
      });
    }
    return {paths,solve};
  }

  Game.fruitGame = () => {
    const run = Game.state;
    const {served} = run.fruitOrder ??= {served:[]};
    const {fruit:tray,counts} = trays[run.trayIndex ?? 0];
    const {paths,solve} = plan(tray);
    function line({dish,image,needs}) {
      return `<li><img src="${Game.image(image)}" alt=""><div><b>${dish}</b>
        <small>${[...needs].join(" ＋ ")}</small></div><strong></strong></li>`;
    }
    Game.panel("阿福的果担",`
      <div class="fruit-tray">
        <div class="fruit-grid" role="group" aria-label="竹匾，每格一份，横竖相连">
          ${[...tray].map((name,i)=>`<button aria-label="第${(i>>2)+1}行第${i%4+1}列，${name}" data-index="${i}">
            <img draggable="false" src="${Game.image(stock[name])}" alt=""></button>`).join("")}
          <svg viewBox="0 0 400 400" aria-hidden="true"><polyline/><polyline/></svg>
        </div>
        <div class="fruit-ready" hidden>
          ${orders.map(o=>`<img alt="${o.dish}" src="${Game.image(o.image)}">`).join("")}
          <b>两家的果子都齐了</b>
        </div>
      </div>
      <section class="food-page">
        <div class="food-title"><span>虹桥</span></div>
        <div class="food-direction">横竖连起食单上的果子，可拐弯</div>
        <h3>周家茶摊<small>现蒸现吃</small></h3>
        <ul>${line(orders[0])}</ul>
        <h3>渡口船家<small>干制、蜜煎好带上路</small></h3>
        <ul>${orders.slice(1).map(line).join("")}</ul>
        <div class="fruit-msg" role="status"></div>
        <div class="food-tools">
          <button class="fruit-undo">撤回</button><button class="fruit-reset">重分</button>
          <button class="fruit-help main">请阿福指点</button>
          <button class="fruit-give main" hidden>交给阿福</button>
        </div>
      </section>`,[],{style:"food fruit-game"});
    const dialog = document.querySelector("dialog");
    const get = selector => dialog.querySelector(selector);
    get(".food-title").append(get("h2"));
    const grid = get(".fruit-grid");
    const buttons = [...grid.querySelectorAll("button")];
    const rows = [...dialog.querySelectorAll(".food-page li")];
    const message = get(".fruit-msg");
    const give = get(".fruit-give");
    const undo = get(".fruit-undo");
    const reset = get(".fruit-reset");
    const help = get(".fruit-help");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let selected = [], hint = [], used, left, next, drag;
    function showPath(rejected=[],stranded=-1) {
      const path = rejected.length ? rejected : hint.length ? hint : selected;
      grid.classList.toggle("retry",!!rejected.length);
      message.classList.toggle("retry",!!rejected.length);
      const points = path.map(i => [50+(i%4)*100,50+(i>>2)*100].join(",")).join(" ");
      grid.querySelectorAll("polyline").forEach(line => line.setAttribute("points", points));
      buttons.forEach((button,i) => {
        button.classList.toggle("marked",selected.includes(i));
        button.classList.toggle("suggested",hint.includes(i));
        button.classList.toggle("rejected",rejected.includes(i));
        button.classList.toggle("stranded",i===stranded);
        button.setAttribute("aria-pressed", selected.includes(i));
      });
    }
    function refresh(text) {
      selected = hint = [];
      used = 0;
      left = counts.slice();
      for (const move of served) {
        used |= move.mask;
        left[move.recipe]--;
      }
      next = solve(used,left);
      const done = next === true;
      rows.forEach((row,i) => {
        row.classList.toggle("served",!left[i]);
        row.querySelector("strong").textContent = left[i] ? (counts[i]-left[i]) + " / " + counts[i] : "齐";
      });
      buttons.forEach((b,i) => b.disabled = Boolean(used & (1<<i)));
      showPath();
      reset.disabled = undo.disabled = !served.length;
      give.hidden = get(".fruit-ready").hidden = !done;
      help.hidden = done;
      grid.hidden = done;
      message.textContent = done ? "茶摊趁热吃，船家留着慢慢吃。" :
        text || "一格一份。依次点选，或按住一路划过。";
      if (done) give.focus({preventScroll:true});
    }
    function retry(path,text,stranded) {
      selected = hint = [];
      drag = null;
      showPath(path,stranded);
      message.textContent = text;
      if (!reduce.matches) {
        for (const i of path) buttons[i].querySelector("img").animate([
          {transform:"translateX(0)"},{transform:"translateX(-6%)"},
          {transform:"translateX(5%)"},{transform:"translateX(0)"}
        ],{duration:240});
      }
    }
    function deliver(move) {
      // Check both orders before accepting a group. A failed attempt never
      // consumes fruit or changes the player's undo history.
      const after = used | move.mask;
      const remaining = left.slice();
      remaining[move.recipe]--;
      if (!solve(after,remaining)) {
        const lone = buttons.findIndex((_,i) => !(after & (1<<i)) &&
          !paths.some(p => remaining[p.recipe] && !(after & p.mask) && (p.mask & (1<<i))));
        const why = lone<0 ? "两家食单配不齐。" : "圈里的"+tray[lone]+"会落单。";
        return retry(move.path,why+"果子已放回，换个连法吧。",lone);
      }
      served.push(move);
      const row = rows[move.recipe];
      if (!reduce.matches) {
        const end = row.querySelector("img").getBoundingClientRect();
        for (const i of move.path) {
          const from = buttons[i].getBoundingClientRect();
          const x = end.left+end.width/2-from.left-from.width/2;
          const y = end.top+end.height/2-from.top-from.height/2;
          buttons[i].querySelector("img").animate([
            {opacity:1,transform:"none"},
            {opacity:.92,transform:`translate(${x/2}px,${y/2-35}px) scale(.72)`},
            {opacity:0,transform:`translate(${x}px,${y}px) scale(.25)`}
          ],{duration:380,easing:"ease-in"});
        }
        row.querySelector("img").animate([{scale:1},{scale:1.18},{scale:1}],{duration:300,delay:300});
      }
      refresh(orders[move.recipe].tip);
    }
    function choose(i) {
      if (next === true || buttons[i].disabled) return;
      if (!hint.includes(i)) hint = [];
      if (selected.includes(i)) {
        selected = selected.slice(0,selected.indexOf(i));
        message.textContent = selected.length ? "再连一份相邻的果子。" : "已放回。换一份试试。";
        return showPath();
      }
      const trial = [...selected,i];
      const possible = paths.filter(move => !(used & move.mask) && left[move.recipe] &&
        trial.every((n,k) => move.path[k] === n));
      const match = possible.find(move => move.path.length === trial.length);
      if (match) {
        drag = null;
        return deliver(match);
      }
      if (!possible.length) {
        const full = paths.find(m => !left[m.recipe] && bits(trial) === m.mask);
        const why = selected.length && !neighbors(selected.at(-1),i) ?
          "只能连上下左右相邻的两格，不能斜跨。" : full ?
          orders[full.recipe].dish+"够了，留些给别家吧。" : "配不成这一味，换个搭配试试。";
        return retry(trial,why);
      } else {
        selected = trial;
        message.textContent = "已选" + trial.map(n=>tray[n]).join("、") + "。可配" +
          [...new Set(possible.map(m => orders[m.recipe].dish))].join("或") + "。";
      }
      showPath();
    }
    grid.onpointerdown = event => {
      const b = event.target.closest("button");
      if (!b || b.disabled || !event.isPrimary || event.button !== 0) return;
      grid.setPointerCapture(event.pointerId);
      const i = Number(b.dataset.index);
      drag = {id:event.pointerId, last:i};
      choose(i);
    };
    grid.onpointermove = event => {
      if (drag?.id !== event.pointerId) return;
      const rect = grid.getBoundingClientRect();
      const x = (event.clientX-rect.left)*4/rect.width;
      const y = (event.clientY-rect.top)*4/rect.height;
      if (x<0 || x>=4 || y<0 || y>=4 || Math.hypot(x%1-.5,y%1-.5)>.46) return;
      const i = Math.floor(x)+4*Math.floor(y);
      if (drag.last !== i) {
        drag.last = i;
        choose(i);
      }
    };
    grid.onpointercancel = grid.onlostpointercapture = grid.onpointerup = () => { drag = null; };
    grid.onclick = event => {
      const b = event.target.closest("button");
      if (!event.detail && b) {
        choose(Number(b.dataset.index));
        if (b.disabled && next!==true) buttons.find(btn=>!btn.disabled)?.focus();
      }
    };
    grid.onkeydown = event => {
      const i = Number(event.target.dataset.index);
      const dir = {ArrowRight:1, ArrowLeft:-1, ArrowDown:4, ArrowUp:-4}[event.key];
      if (!dir) return;
      event.preventDefault();
      let j = i;
      while (buttons[j+dir] && neighbors(j,j+dir)) {
        j += dir;
        if (!buttons[j].disabled) return buttons[j].focus();
      }
    };
    undo.onclick = () => { served.pop(); refresh("上一份已放回竹匾。"); };
    reset.onclick = () => { served.length = 0; refresh(); };
    help.onclick = () => {
      selected = [];
      hint = next.path;
      showPath();
      message.textContent = "照金线连起" + hint.map(i=>tray[i]).join("、") + "，配一份" + orders[next.recipe].dish + "。";
    };
    give.onclick = () => {
      if (used !== 0xffff || left.some(Boolean)) return;
      run.fruitOrder = null;
      run.trayIndex = ((run.trayIndex ?? 0)+1)%trays.length;
      if (!run.packing.completed) {
        run.packing.completed = true;
        Game.newNote("fu");
        Game.refresh();
      }
      Game.reportFruit();
    };
    refresh();
  };
})();
