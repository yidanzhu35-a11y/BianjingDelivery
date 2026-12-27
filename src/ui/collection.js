const CHRONICLE_RESET_ON_RELOAD = false;

(() => {
  const palace = "故宫博物院藏 · 北宋张择端《清明上河图》卷";
  const records = {
    river:["虹桥与汴河","走上虹桥","scenes/market",
      "仁宗庆历年间，宿州知州陈希亮见当地汴河旧桥常损官舟、害人命，便效法青州飞桥造法，跨汴河修建无柱飞桥。据《宋史·陈希亮传》等史料记载，宋仁宗下诏赐缣褒奖，并将此法推广至京畿到泗州的汴河沿线，“至今沿汴皆飞桥，为往来之利，俗曰虹桥”",
      "《宋史·陈希亮传》"],
    drink:["宋代茶饮","在街市点击茶摊买茶","cast/zhou",
      "宋代茶饮已深入朝野日用，既位列寻常百姓的生活必需，亦是关乎茶税与“以茶易马”的战略物资。当时主流多行“点茶法”，将团饼茶碾末入盏、分次注水，再以茶匙或茶筅击拂出绵密白沫，时人常借“斗茶”比拼汤色与沫饽持久度。北宋蔡襄《茶录》记载：“茶色白，宜黑盏，建安所造者绀黑，纹如兔毫”，建窑黑釉盏因而备受推崇。汴京街市间，既有供人歇脚叙谈的茶坊，路畔亦常见支伞设座的茶摊，以及售卖花果草本“饮子”的小摊，尽显宋代市井茶风之盛。",
      "蔡襄《茶录》、孟元老《东京梦华录》卷二"],
    trade:["宋代商业","查看食店的招牌","scenes/shop",
      "北宋时期，东京逐步突破封闭的坊市与宵禁旧制，商铺得以临街设肆、占道“侵街”，日常饮食消费也日益依赖街市供给。据《东京梦华录》记载，汴京闹市“夜市直至三更尽，才五更又复开张”，不少市井经纪之家亦“往往只于市店旋置饮食，不置家蔬”。",palace],
    jobs:["汴京百业","把馒头送到客人手中","scenes/tea",
      "从河边走到城门，一件货物要经多少双手？找找船上的水手、路上的脚夫和街边的商贩。他们在画卷里相隔几步，做的活儿却各不相同。",palace],
    fruit:["宋代果品","帮阿福装满两筐果子","props/pear",
      "汴京的梨有几种吃法？孟元老记下冬日夜市有鹅梨、石榴，也写到街巷有人卖蒸梨枣。阿福筐里的果子，换个做法就能端出一碗热食。","孟元老《东京梦华录》卷三"]
  };

  const storageKey = "game_chronicle_v1";
  // Only opt in entries that do not double as a flag for the current mission.
  const persistentEntries = new Set(["river","trade","drink"]);
  const pendingByRun = new WeakMap();
  const dialog = document.querySelector("dialog");
  const count = document.querySelector("#book-count");
  const dot = document.querySelector("#book .chronicle-dot");
  const total = Object.keys(records).length;
  let saved = {};

  try {
    if (CHRONICLE_RESET_ON_RELOAD) localStorage.removeItem(storageKey);
    else {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (data && typeof data === "object" && !Array.isArray(data)) saved = data;
    }
  } catch {
    // The registry still works in the current tab when storage is unavailable.
  }

  function save(id,isNew) {
    if (!persistentEntries.has(id)) return;
    saved[id] = isNew;
    try {
      localStorage.setItem(storageKey,JSON.stringify(saved));
    } catch {
      // Keep the current session playable with restricted storage.
    }
  }

  Game.restoreChronicle = () => {
    const {unlocked,chronicleNew} = Game.state;
    for (const id of persistentEntries) {
      if (!Object.hasOwn(saved,id) || typeof saved[id] !== "boolean" || unlocked.includes(id)) continue;
      unlocked.push(id);
      if (saved[id]) chronicleNew.push(id);
    }
  };
  Game.restoreChronicle();

  Game.chronicleProgress = (separator = "/") => Game.state.unlocked.length + separator + total;
  Game.refreshChronicleButton = () => {
    const progress = Game.chronicleProgress();
    if (count.textContent !== progress) count.textContent = progress;
    dot.hidden = Game.state.chronicleNew.length === 0;
  };

  function canUnlock(id,run) {
    return Object.hasOwn(records,id) && !run.unlocked.includes(id) && !pendingByRun.get(run)?.has(id);
  }

  function collect(id,run,isNew) {
    run.unlocked.push(id);
    if (isNew) run.chronicleNew.push(id);
    Game.refreshChronicleButton();
    if (dialog.open && dialog.classList.contains("chronicle")) {
      showCollection(dialog.querySelector(".book article").dataset.page);
    }
  }

  Game.unlock = id => {
    const run = Game.state;
    if (!canUnlock(id,run)) return;
    collect(id,run,false);
    save(id,false);
    if (!dialog.open) Game.toast("见闻录收录 · " + records[id][0]);
  };

  Game.unlockChronicle = (id,origin) => {
    const run = Game.state;
    if (!canUnlock(id,run)) return false;
    const pending = pendingByRun.get(run) ?? new Set();
    pendingByRun.set(run,pending);
    pending.add(id);
    // Save the earned entry before the animation in case the page reloads mid-flight.
    save(id,true);
    Game.flyToChronicle(origin,() => {
      pending.delete(id);
      if (Game.state !== run) return;
      collect(id,run,true);
      Game.showChronicleArrival(records[id][0]);
    });
    return true;
  };

  function showCollection(id) {
    const {unlocked,chronicleNew} = Game.state;
    const [title,hint,asset,body,source] = records[id];
    const entries = Object.entries(records).map(([key,[name]]) =>
      `<button data-entry="${key}" aria-pressed="${key===id}">${unlocked.includes(key) ? "◆" : "◇"}　${name}${chronicleNew.includes(key) ? '<span class="chronicle-stamp">新</span>' : ""}</button>`);
    const readingClass = persistentEntries.has(id) ? ' class="chronicle-history"' : "";
    const page = unlocked.includes(id) ?
      `<img src="assets/${asset}.webp" alt="${title}游戏插画"><p${readingClass}>${body}</p><small>游戏插画 · 参考出处<br>${source}</small>` :
      `<p>尚未收录</p><p>寻访提示 · ${hint}</p>${id === "river" ? "<p>在虹桥选择「听船工说话」，读完对话。</p>" : ""}${id === "drink" ? "<p>也可以查看街市左侧茶壶，读完后合上。</p>" : ""}`;
    Game.panel("汴京见闻录　" + Game.chronicleProgress(" / "),`
      <div class="book"><aside>${entries.join("")}</aside><article data-page="${id}"><h3>${title}</h3>${page}</article></div>`,
      Game.state.delivered ? [Game.choice("查看结算",Game.summary),Game.choice("继续逛逛",Game.close,true)] : [],
      {style:"chronicle"});
    for (const button of dialog.querySelectorAll("[data-entry]")) {
      button.onclick = () => Game.collection(button.dataset.entry);
    }
  }

  Game.collection = id => {
    const {unlocked,chronicleNew} = Game.state;
    if (!Object.hasOwn(records,id)) {
      showCollection(unlocked.find(key => !chronicleNew.includes(key)) ?? unlocked[0] ?? "river");
      return;
    }
    const index = chronicleNew.indexOf(id);
    if (index !== -1) {
      chronicleNew.splice(index,1);
      save(id,false);
      Game.refreshChronicleButton();
    }
    showCollection(id);
  };
})();
