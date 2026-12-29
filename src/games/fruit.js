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
      if (used === 0xffff) return left.every(count => count === 0);
      const first = (used+1) & ~used;
      return paths.find(({mask,recipe}) => {
        if (!(mask & first) || (mask & used) || left[recipe] <= 0) return false;
        const next = left.slice();
        next[recipe]--;
        return solve(used | mask,next);
      });
    }
    return solve;
  }

  Game.fruitGame = () => {
    const run = Game.state;
    const {served} = run.fruitOrder ??= {served:[]};
    const {fruit:tray,counts} = trays[run.trayIndex ?? 0];
    const solve = plan(tray);
    function line({dish,image,needs}) {
      return `<li><img src="${Game.image(image)}" alt=""><div><b>${dish}</b>
        <small>${[...needs].join(" ＋ ")}</small></div>
        <div class="fruit-count">
          <strong></strong>
          <button class="fruit-return" hidden><b></b><small>退一份</small></button>
        </div></li>`;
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
    let selected = [], hint = [], used, left, done, drag;
    function showPath(rejected=[]) {
      const path = rejected.length ? rejected : hint.length ? hint : selected;
      grid.classList.toggle("retry",!!rejected.length);
      message.classList.toggle("retry",!!rejected.length);
      const points = path.map(i => [50+(i%4)*100,50+(i>>2)*100].join(",")).join(" ");
      grid.querySelectorAll("polyline").forEach(line => line.setAttribute("points", points));
      buttons.forEach((button,i) => {
        button.classList.toggle("marked",selected.includes(i));
        button.classList.toggle("suggested",hint.includes(i));
        button.classList.toggle("rejected",rejected.includes(i));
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
      done = used === 0xffff && left.every(count => count === 0);
      rows.forEach((row,i) => {
        const total = counts[i]-left[i];
        const count = total + " / " + counts[i];
        const normal = row.querySelector("strong");
        const returnButton = row.querySelector(".fruit-return");
        row.classList.toggle("served",left[i] === 0);
        normal.hidden = left[i] < 0;
        normal.textContent = left[i] === 0 ? "齐" : count;
        returnButton.hidden = left[i] >= 0;
        returnButton.querySelector("b").textContent = count;
        returnButton.setAttribute("aria-label",`${orders[i].dish}已配 ${total} 份，食单要 ${counts[i]} 份。退回最近配的一份`);
      });
      buttons.forEach((b,i) => b.disabled = Boolean(used & (1<<i)));
      showPath();
      reset.disabled = undo.disabled = !served.length;
      give.hidden = get(".fruit-ready").hidden = !done;
      help.hidden = done;
      grid.hidden = done;
      message.textContent = done ? "茶摊趁热吃，船家留着慢慢吃。" :
        used === 0xffff ? "果子分完了。点红色数字退回多配的果子。" :
        text || (left.some(count => count < 0) ? "点红色数字，可退回多配的果子。" :
          "一格一份。依次点选，或按住一路划过。");
      if (done) give.focus({preventScroll:true});
    }
    function retry(path,text) {
      selected = hint = [];
      drag = null;
      showPath(path);
      message.textContent = text;
      if (!reduce.matches) {
        for (const i of path) buttons[i].querySelector("img").animate([
          {transform:"translateX(0)"},{transform:"translateX(-6%)"},
          {transform:"translateX(5%)"},{transform:"translateX(0)"}
        ],{duration:240});
      }
    }
    function deliver(move) {
      served.push(move);
      const row = rows[move.recipe];
      const {dish,tip} = orders[move.recipe];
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
      refresh(left[move.recipe] <= 0 ? `${dish}配多了。点红色数字可退一份。` : tip);
    }
    function choose(i) {
      if (done || buttons[i].disabled) return;
      if (!hint.includes(i)) hint = [];
      if (selected.includes(i)) {
        selected = selected.slice(0,selected.indexOf(i));
        message.textContent = selected.length ? "再连一份相邻的果子。" : "已放回。换一份试试。";
        return showPath();
      }
      const trial = [...selected,i];
      if (selected.length && !neighbors(selected.at(-1),i)) {
        return retry(trial,"只能连上下左右相邻的果子，不能斜跨。");
      }
      const possible = orders.filter(({needs}) => {
        for (const index of trial) {
          if (!needs.includes(tray[index])) return false;
          needs = needs.replace(tray[index],"");
        }
        return true;
      });
      const match = possible.find(({needs}) => needs.length === trial.length);
      if (match) {
        drag = null;
        return deliver({path:trial, recipe:orders.indexOf(match), mask:bits(trial)});
      }
      if (!possible.length) {
        return retry(trial,"食单上没有这个搭配，换一组试试。");
      }
      selected = trial;
      message.textContent = "已选" + trial.map(n=>tray[n]).join("、") + "。可配" +
        possible.map(({dish}) => dish).join("或") + "。";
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
        if (b.disabled && !done) buttons.find(btn=>!btn.disabled)?.focus();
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
    rows.forEach((row,recipe) => {
      const button = row.querySelector(".fruit-return");
      button.onclick = () => {
        if (left[recipe] >= 0) return;
        const index = served.findLastIndex(move => move.recipe === recipe);
        served.splice(index,1);
        refresh(`一份${orders[recipe].dish}的果子已放回竹匾。`);
        if (button.hidden) undo.focus({preventScroll:true});
      };
    });
    help.onclick = () => {
      selected = [];
      hint = [];
      if (left.some(count => count < 0)) {
        showPath();
        message.textContent = "先点红色数字，退回多配的果子。";
        return;
      }
      const next = solve(used,left);
      if (!next) {
        showPath();
        message.textContent = "余下的果子凑不齐食单。撤回一份，换个连法试试。";
        return;
      }
      hint = next.path;
      showPath();
      message.textContent = "照金线连起" + hint.map(i=>tray[i]).join("、") + "，配一份" + orders[next.recipe].dish + "。";
    };
    give.onclick = () => {
      if (!done) return;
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
