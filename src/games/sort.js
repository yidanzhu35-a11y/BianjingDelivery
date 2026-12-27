(() => {
  const {talk} = Game;
  const baskets = [
    {name:"深竹筐", width:3, depth:3, layers:2},
    {name:"长竹筐", width:5, depth:2, layers:1}
  ];
  const fruit = [
    {name:"水蜜桃", asset:"peach", count:8, width:1, depth:1},
    {name:"黄梨", asset:"pear", count:4, width:2, depth:1},
    {name:"红枣包", asset:"date", count:3, width:2, depth:2}
  ];
  const area = item => item.width * item.depth;
  const capacity = baskets.map(b => area(b) * b.layers);
  const total = fruit.reduce((sum, item) => sum + item.count, 0);

  // Replay the short move list so undo and reopening use the same occupancy rules.
  function contents(moves) {
    const used = [0, 0];
    const remaining = fruit.map(item => item.count);
    for (const move of moves) {
      used[move.basket] += area(move);
      remaining[move.type]--;
    }
    return {used, remaining};
  }

  function layerUsed(moves, basket, layer) {
    return moves.filter(p => p.basket === basket && p.layer === layer)
      .reduce((sum, p) => sum + area(p), 0);
  }

  function findSpace(moves, basket, type) {
    const bin = baskets[basket];
    const item = fruit[type];
    const packed = moves.filter(move => move.basket === basket);
    // Removing a lower item leaves the upper tray intact. Fill the gap first.
    let layer = 0;
    while (layer < bin.layers && layerUsed(packed, basket, layer) === area(bin)) layer++;
    if (layer >= bin.layers) return null;
    const shapes = [[item.width, item.depth]];
    if (item.width !== item.depth) shapes.push([item.depth, item.width]);
    for (let z = 0; z < bin.depth; z++) {
      for (let x = 0; x < bin.width; x++) {
        for (const [width, depth] of shapes) {
          if (x + width > bin.width || z + depth > bin.depth) continue;
          const overlaps = packed.some(p => p.layer === layer &&
            x < p.x + p.width && p.x < x + width && z < p.z + p.depth && p.z < z + depth);
          if (!overlaps) return {basket, type, layer, x, z, width, depth};
        }
      }
    }
    return null;
  }

  let audio;
  function chime(index, complete) {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const pitch = [294,330,370,440,494,588,660,740][index % 8];
    for (const [i, hz] of (complete ? [588,740,880] : [pitch]).entries()) {
      const note = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + .23 + i * .08;
      note.frequency.value = hz;
      gain.gain.setValueAtTime(.04, start);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .32);
      note.connect(gain).connect(audio.destination);
      note.start(start);
      note.stop(start + .33);
    }
  }

  Game.reportFruit = () => {
    function collectFruit() {
      if (!Game.state.packing.completed) return;
      const actor = document.querySelector('[data-actor="fu"]');
      Game.unlockChronicle("fruit",actor?.querySelector(".npc-overhead > span") ?? actor);
    }
    talk("fu","货郎 · 阿福","多亏你啦，{{playerName}}！对岸茶棚，确实有人等着收馒头。我只听清了一个「青」字。",{
      onClose:collectFruit,
      next() {
        talk("fu","货郎 · 阿福","青衣裳？青头巾？问问那里的伙计小满准没错。",{onClose:collectFruit});
      }
    });
  };

  Game.sort = () => {
    const state = Game.state.packing;
    const {moves} = state;
    Game.panel("阿福的货担", `
      <div class="pack-tools">
        <button class="undo">撤回</button><button class="restart">重装</button>
      </div>
      <div class="pack-hint" role="status"></div>
      <div class="pack-stage">
        <canvas aria-hidden="true"></canvas>
        ${baskets.map(b => `<button class="pack-bin"><span>${b.name} · ${b.layers === 2 ? "双层" : "单层"}　<b></b></span></button>`).join("")}
        <button class="peek" hidden>查看底层</button>
        <div class="pack-stock">
          ${fruit.map(item => `<button class="pack-item">
            <strong>${item.name} <b></b></strong>
            <small><i style="--w:${item.width};--d:${item.depth}"></i>${item.width} × ${item.depth}</small>
          </button>`).join("")}
        </div>
        <button class="handover primary" hidden>交给阿福　›</button>
      </div>`, [], {style:"packing"});
    const dialog = document.querySelector("dialog");
    const hint = dialog.querySelector(".pack-hint");
    const bins = [...dialog.querySelectorAll(".pack-bin")];
    const items = [...dialog.querySelectorAll(".pack-item")];
    const undo = dialog.querySelector(".undo");
    const restart = dialog.querySelector(".restart");
    const handover = dialog.querySelector(".handover");
    const peek = dialog.querySelector(".peek");
    let bottomOnly = false;
    const canvas = dialog.querySelector("canvas");
    const view = Game.basketView(canvas, baskets, fruit, bins, items);
    let timer;
    function stop() {
      clearTimeout(timer);
    }
    function dispose(event) {
      // A queued close from the preceding dialog can arrive after this panel opens.
      if (event && dialog.open && canvas.isConnected) return;
      stop();
      view.dispose();
      dialog.removeEventListener("close", dispose);
      window.removeEventListener("blur", stop);
    }
    dialog.addEventListener("close", dispose);
    window.addEventListener("blur", stop);

    function refresh(message) {
      const {used, remaining} = contents(moves);
      const done = moves.length === total;
      const selected = done ? null : state.selected;
      const lower = layerUsed(moves, 0, 0);
      const upper = used[0] - lower;
      if (!upper) bottomOnly = false;
      peek.hidden = !upper;
      peek.textContent = bottomOnly ? "显示双层" : "查看底层";
      peek.setAttribute("aria-pressed", bottomOnly);
      bins.forEach((button, i) => {
        button.setAttribute("aria-pressed", selected === i);
        button.querySelector("b").textContent = i === 0 ?
          `底层 ${lower}/9　上层 ${upper}/9` : `已装 ${used[i]}/10 格`;
      });
      items.forEach((button, i) => {
        button.disabled = !remaining[i];
        button.querySelector("b").textContent = "× " + remaining[i];
      });
      undo.disabled = restart.disabled = !moves.length;
      handover.hidden = !done;
      dialog.querySelector(".pack-stock").hidden = done;
      if (done) hint.textContent = "两筐都装满了，正好挑上路！";
      else if (bottomOnly) hint.textContent = "正在查看底层 · 点筐里的果子取回";
      else if (message) hint.textContent = message;
      else if (selected === null) hint.textContent = "先选一只竹筐，再点果子装入。长按可连装";
      else if (used[selected] === capacity[selected]) hint.textContent = "这筐满啦，点筐内果子取回，或换筐继续";
      else hint.textContent = baskets[selected].name + " · 点下方装入，长按连装，点筐内取回";
      view.update(moves, selected, remaining, bottomOnly);
    }

    function pack(type) {
      const {selected} = state;
      if (selected === null) {
        hint.textContent = "先点一只竹筐，选好再装";
        return false;
      }
      const {used, remaining} = contents(moves);
      if (!remaining[type]) return false;
      const move = findSpace(moves, selected, type);
      if (!move) {
        const stuck = !baskets.some((_, i) => fruit.some((_, j) => remaining[j] && findSpace(moves, i, j)));
        hint.textContent = stuck ? "点筐里的货物取回，腾出连续空位" :
          used[selected] === capacity[selected] ? "这筐已满，点另一筐继续装" :
          "这层放不下" + fruit[type].name + "，换个筐或换小些的果子";
        items[type].animate([{translate:"-5px"},{translate:"5px"},{translate:"0"}], {duration:170});
        return false;
      }
      moves.push(move);
      const filled = used[selected] + area(move);
      const full = filled === capacity[selected];
      const nextLayer = selected === 0 && move.layer === 0 && layerUsed(moves,0,0) === area(baskets[0]);
      if (nextLayer || move.layer === 1) bottomOnly = false;
      refresh(nextLayer ? "底层满了，接着装上层" : "");
      if (full) {
        bins[selected].firstElementChild.animate(
          [{scale:"1"}, {scale:"1.09"}, {scale:"1"}], {duration:320,delay:220}
        );
      }
      chime(moves.length - 1, full || nextLayer);
      return !full && remaining[type] > 1;
    }

    function takeBack(move) {
      stop();
      moves.splice(moves.indexOf(move),1);
      state.selected = move.basket;
      bottomOnly = move.basket === 0 && move.layer === 0;
      refresh("已取回" + fruit[move.type].name + "，可以重新摆放");
    }
    peek.onclick = () => {
      stop();
      state.selected = 0;
      bottomOnly = !bottomOnly;
      refresh();
    };
    bins.forEach((button, i) => {
      button.onclick = event => {
        stop();
        const move = view.pick(event, i);
        if (move) return takeBack(move);
        if (i !== 0) bottomOnly = false;
        state.selected = i;
        refresh();
      };
    });
    items.forEach((button, type) => {
      let repeated = false;
      function repeat() {
        repeated = true;
        if (pack(type)) timer = setTimeout(repeat, 270);
      }
      button.onpointerdown = event => {
        if (event.button !== 0 || !event.isPrimary) return;
        stop();
        repeated = false;
        button.setPointerCapture(event.pointerId);
        timer = setTimeout(repeat, 350);
      };
      button.onpointermove = event => {
        if (!button.hasPointerCapture(event.pointerId)) return;
        const rect = button.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) {
          stop();
          repeated = true;
        }
      };
      button.onlostpointercapture = button.onpointercancel = button.onpointerup = stop;
      button.oncontextmenu = event => event.preventDefault();
      button.onclick = event => {
        if (!repeated || event.detail === 0) pack(type);
      };
    });
    undo.onclick = () => takeBack(moves[moves.length-1]);
    restart.onclick = () => {
      stop();
      moves.length = 0;
      state.selected = null;
      refresh();
    };
    handover.onclick = () => {
      const {used,remaining} = contents(moves);
      if (moves.length !== total || remaining.some(count => count !== 0) ||
          used.some((filled,i) => filled !== capacity[i])) return;
      dispose();
      if (!state.completed) {
        state.completed = true;
        Game.newNote("fu");
        Game.refresh();
      }
      Game.reportFruit();
    };
    refresh();
  };
})();
