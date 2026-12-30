const CHRONICLE_RESET_ON_RELOAD = false;
const DEFAULT_ILLUSTRATION_REFERENCE = {
  label:"游戏插画 · 参考出处",
  text:"故宫博物院藏 · 北宋张择端《清明上河图》卷",
  url:"https://www.dpm.org.cn/collection/paint/228226.html",
  title:"前往故宫博物院官网查看《清明上河图》原图"
};

(() => {
  const records = {
    trade: {
      title: "宋代商业",
      tagline: "不设宵禁的不夜城，连叫外卖都是日常？",
      hint: "查看食店的招牌",
      asset: "cards/commerce.jpg",
      body: "北宋时期，东京逐步突破封闭的坊市与宵禁旧制，商铺得以临街设肆、占道“侵街”，日常饮食消费也日益依赖街市供给。据《东京梦华录》记载，汴京闹市“夜市直至三更尽，才五更又复开张”，不少市井经纪之家亦“往往只于市店旋置饮食，不置家蔬”。",
      historicalSource: "（宋）孟元老《东京梦华录》卷三《马行街铺席》（坊市夜市与市店饮食）"
    },
    drink: {
      title: "宋代茶饮",
      tagline: "千年前的大宋，喝茶竟像在做拉花！",
      hint: "在街市跟周娘子点成一盏茶",
      asset: "cards/tea-drinks.jpg",
      body: "宋代茶饮已深入朝野日用，既位列寻常百姓的生活必需，亦是关乎茶税与“以茶易马”的战略物资。当时主流多行“点茶法”，将团饼茶碾末入盏、分次注水，再以茶匙或茶筅击拂出绵密白沫，时人常借“斗茶”比拼汤色与沫饽持久度。北宋蔡襄《茶录》记载：“茶色白，宜黑盏，建安所造者绀黑，纹如兔毫”，建窑黑釉盏因而备受推崇。汴京街市间，既有供人歇脚叙谈的茶坊，路畔亦常见支伞设座的茶摊，以及售卖花果草本“饮子”的小摊，尽显宋代市井茶风之盛。",
      historicalSource: "赵佶《大观茶论·点》、蔡襄《茶录》、孟元老《东京梦华录》、《宋史·食货志》。七汤体验参考温州博物馆宋式点茶示范。",
      extraHint: "也可以查看街市左侧茶壶，读完后合上。"
    },
    river: {
      title: "虹桥与汴河",
      tagline: "不靠石墩架长虹，串起汴京最热闹的水陆枢纽",
      hint: "走上虹桥",
      asset: "cards/hongqiao.jpg",
      body: "仁宗庆历年间，宿州知州陈希亮见当地汴河旧桥常损官舟、害人命，便效法青州飞桥造法，跨汴河修建无柱飞桥。据《宋史·陈希亮传》等史料记载，宋仁宗下诏赐缣褒奖，并将此法推广至京畿到泗州的汴河沿线，“至今沿汴皆飞桥，为往来之利，俗曰虹桥”",
      historicalSource: "（元）脱脱等《宋史·陈希亮传》",
      extraHint: "在虹桥选择「听船工说话」，读完对话。"
    },
    fruit: {
      title: "宋代果品",
      tagline: "天南地北的鲜果蜜饯，都往汴京城里跑",
      hint: "在虹桥帮阿福配齐两家的食单",
      asset: "cards/fruit.jpg",
      illustrationNote: "蒸梨枣插画据食名绘制，器皿与摆盘为游戏创作。",
      body: "同一份梨，留给街坊还是送上远船？孟元老笔下，北宋汴京有专门买卖果木的果子行，巷子里还有人卖蒸梨枣。换到南宋江南，临安的食单把梨肉、枣圈列入干果子，市面上还有蜜金桃。切开晾干，或拿蜜糖煎渍，果子的滋味变了，也更经得起远路。阿福这一担，借了两地的吃法来配货。每格算一份，数量是游戏里的约定。",
      historicalSource: "孟元老《东京梦华录》卷三、周密《武林旧事》卷九、《繁胜录》。参阅葛一《宋代江南的水果产业》第 50 页。"
    },
    jobs: {
      title: "汴京百业",
      tagline: "三百六十行挤满街头，卷出最鲜活的大宋烟火气",
      hint: "把馒头送到客人手中",
      asset: "cards/trades.jpg",
      body: "汴河舟楫汇集四方物资，撑起了汴京细密分工的“百业”网络。宋代绢帛既是日常衣料与大宗商品，亦常用于赋税折纳与官府赏赐。货船抵京靠岸后，通常须经脚夫肩扛过板、管事发筹计数，再装上太平车、平头车或独轮车转运入城，分送官仓或铺席。据《东京梦华录》记载，城内专营金银彩帛交易的“界身”，“每一交易，动即千万”；诸行百户衣着亦各有本色，路人往往一望便知其行当。从码头力役到车夫行商，环环相扣的分工维系着整座都城的运转。",
      historicalSource: "（宋）孟元老《东京梦华录》卷二（“界身”及金银彩帛大宗交易）、卷五（诸行百户衣装本色）",
      extraHint: "也可以在对岸茶棚旁听码头闲谈，读完对话。"
    }
  };

  const storageKey = "game_chronicle_v1";
  // Only opt in entries that do not double as a flag for the current mission.
  const persistentEntries = new Set(["river","trade","drink","jobs","fruit"]);
  const pendingByRun = new WeakMap();
  const dialog = document.querySelector("dialog");
  const hud = document.querySelector("#book");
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
    for (const id of Object.keys(saved)) {
      if (!persistentEntries.has(id) || typeof saved[id] !== "boolean" || unlocked.includes(id)) continue;
      unlocked.push(id);
      if (saved[id]) chronicleNew.push(id);
    }
  };
  Game.restoreChronicle();

  Game.chronicleProgress = (separator = "/") => Game.state.unlocked.length + separator + total;
  const complete = () => Game.state.unlocked.length === total;
  Game.chronicleComplete = complete;
  const sections = {
    city:{title:"市井见闻", entries:Object.entries(records).map(([id,item]) => ({id,...item})),
      owns:id => Game.state.unlocked.includes(id)},
    food:{title:"汴京食谱", entries:BOOK_RECIPES, owns:id => Game.unlockedFoods.has(id)},
    hunt:{title:"画中寻味", entries:SCROLL_HUNT_LEVELS, owns:id => Game.foundScrollHunts.has(id)}
  };

  // Unlocks still belong to their original stores. This ledger records only reading order
  // and read acknowledgements (0). Legacy city entries keep their persistent read flag.
  const ledgerKey = "game_book_reading_v1";
  let ledger = {};
  try {
    const data = JSON.parse(sessionStorage.getItem(ledgerKey));
    if (data && typeof data === "object" && !Array.isArray(data)) ledger = data;
  } catch { /* Reading works without storage. */ }
  let sequence = Math.max(0,...Object.values(ledger).filter(Number.isSafeInteger));
  function saveLedger() {
    try { sessionStorage.setItem(ledgerKey,JSON.stringify(ledger)); } catch { /* In-memory ledger. */ }
  }
  if (Game.state.unlocked.includes("drink")) Game.collectFood("song_diancha",false);
  for (const [section,ids] of Object.entries({
    city:Game.state.chronicleNew,food:Game.unlockedFoods,hunt:Game.foundScrollHunts
  })) {
    for (const id of ids) {
      const key = section + "." + id;
      if (!Object.hasOwn(ledger,key)) ledger[key] = ++sequence;
    }
  }
  saveLedger();

  function unread(section,id) {
    return section === "city" ? Game.state.chronicleNew.includes(id) :
      sections[section].owns(id) && ledger[section + "." + id] > 0;
  }
  function latest(section) {
    let latestEntry, rank = -1;
    for (const name of section ? [section] : Object.keys(sections)) {
      for (const {id} of sections[name].entries) {
        const order = ledger[name + "." + id] || 0;
        if (unread(name,id) && order > rank) {
          latestEntry = {section:name,id};
          rank = order;
        }
      }
    }
    return latestEntry;
  }
  Game.refreshChronicleButton = () => {
    dot.hidden = !latest();
    hud.setAttribute("aria-label",dot.hidden ? "汴京见闻录" : "汴京见闻录，有新收录");
  };

  let section, pageId;
  const isBookOpen = () => dialog.open && dialog.classList.contains("field-book");

  Game.noteBookDiscovery = (name,id) => {
    Game.playWoodClick("stamp");
    ledger[name + "." + id] = ++sequence;
    saveLedger();
    Game.refreshChronicleButton();
    if (isBookOpen()) {
      refreshIndicators();
      if (section === name && pageId === id) renderPage();
    }
    const title = sections[name].entries.find(item => item.id === id).title;
    const kind = {city:"见闻",food:"食谱",hunt:"印章"}[name];
    Game.showChronicleArrival(title,name === "city" && complete(),kind);
  };

  function canUnlock(id,run) {
    return Object.hasOwn(records,id) && !run.unlocked.includes(id) && !pendingByRun.get(run)?.has(id);
  }
  function collect(id,run) {
    run.unlocked.push(id);
    run.chronicleNew.push(id);
    save(id,true);
    Game.noteBookDiscovery("city",id);
    if (id === "drink") Game.collectFood("song_diancha");
  }
  Game.unlock = id => {
    if (canUnlock(id,Game.state)) collect(id,Game.state);
  };
  Game.unlockChronicle = (id,origin) => {
    const run = Game.state;
    if (id === "drink") run.travel.tea = true;
    if (!canUnlock(id,run)) return false;
    const pending = pendingByRun.get(run) ?? new Set();
    pendingByRun.set(run,pending);
    pending.add(id);
    save(id,true);
    Game.flyToChronicle(origin,() => {
      pending.delete(id);
      if (Game.state === run) collect(id,run);
    });
    return true;
  };

  function markRead() {
    if (!unread(section,pageId)) return;
    if (section === "city") {
      const fresh = Game.state.chronicleNew;
      fresh.splice(fresh.indexOf(pageId),1);
      save(pageId,false);
    }
    ledger[section + "." + pageId] = 0;
    saveLedger();
    refreshIndicators();
    Game.refreshChronicleButton();
  }

  function cityPage(item) {
    const illustration = DEFAULT_ILLUSTRATION_REFERENCE;
    const credit = item.illustrationNote ? item.illustrationNote :
      `<b>${illustration.label}</b><a class="chronicle-illustration-link" href="${illustration.url}" target="_blank" rel="noopener noreferrer" title="${illustration.title}">${illustration.text}</a>`;
    return `<p class="book-lead">${item.tagline}</p><img src="assets/${item.asset}" alt="${item.title}游戏插画">
      <p class="chronicle-history">${item.body}</p>
      <div class="chronicle-meta"><small class="chronicle-reference"><b>史料参照：</b>${item.historicalSource}</small><small class="chronicle-credit">${credit}</small></div>`;
  }
  function recipePage(item) {
    const {card} = item;
    const art = card.image ?
      `<button class="knowledge-image book-recipe-image" aria-haspopup="dialog" data-zoom-badge="${card.zoomBadge || ""}"><img src="${card.image}" alt="${card.alt}"></button>` :
      `<div class="book-ink-seal">${card.seal}</div>`;
    return `<small class="book-place">初遇于 ${item.place || "汴京食店"}</small>
      <p class="book-lead">${item.tagline}</p>${art}
      <h4>汴京食话</h4>${item.story.map(text => `<p class="chronicle-history">${text}</p>`).join("")}
      <details class="chronicle-meta"><summary>展开古籍出处与插画来源</summary>
        <small><b>史料出处：</b>${item.source}</small><small><b>插画来源：</b>${card.imageCredit}</small>
      </details>`;
  }
  function huntPage(level) {
    return `<div class="hunt-plane book-painting" data-found>
        <img src="${level.image}" alt="${level.alt}">${Game.scrollHuntTargets(level)}
      </div><p class="chronicle-history">${level.story}</p>
      <div class="chronicle-meta"><small><b>古画与文献出处：</b>${level.source}</small></div>
      <button class="book-open-hunt">展开画卷重温</button>`;
  }
  function lockedPage(item) {
    if (section === "hunt") {
      const scene = Game.scenes[item.scene].name;
      const visited = Game.visitedScrollHunts.has(item.id);
      return `<p>尚未寻得</p><p>寻访提示 · 到${scene}点「画中寻味」，${item.hint}。</p>
        ${visited ? '<p>也可点击下方按钮直接前往该关原画寻味。</p><button class="book-open-hunt">展开画卷寻味</button>' : `<p>请先前往${scene}，到访后可从此处展开画卷。</p>`}`;
    }
    return `<p>尚未收录</p><p>寻访提示 · ${item.unlockHint || item.hint}</p>${item.extraHint ? `<p>${item.extraHint}</p>` : ""}`;
  }
  function renderPage() {
    const article = dialog.querySelector(".book article");
    const item = sections[section].entries.find(entry => entry.id === pageId);
    const owned = sections[section].owns(pageId);
    const badge = !owned || section === "city" ? "" : section === "hunt" ?
      `<span class="hunt-stamp">${item.stamp}</span>` : '<span class="chronicle-stamp">已收录</span>';
    const renderer = {city:cityPage,food:recipePage,hunt:huntPage}[section];
    article.dataset.page = pageId;
    article.innerHTML = `<div class="book-page-heading"><h3 id="chronicle-entry-title">${item.title}</h3>${badge}</div>` +
      (owned ? renderer(item) : lockedPage(item));
    article.scrollTop = 0;
    const picture = article.querySelector(".knowledge-image");
    if (picture) Game.attachKnowledgeImage(picture);
    const openHunt = article.querySelector(".book-open-hunt");
    if (openHunt) openHunt.onclick = () => {
      markRead();
      Game.close();
      Game.openScrollHunt(item.id);
    };
  }

  function refreshIndicators() {
    for (const tab of dialog.querySelectorAll("[data-book-tab]")) {
      const name = tab.dataset.bookTab;
      const {entries,owns} = sections[name];
      const active = section === name;
      tab.setAttribute("aria-selected",String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.querySelector("small").textContent = "(" + entries.filter(item => owns(item.id)).length + "/" + entries.length + ")";
      tab.querySelector(".book-tab-dot").hidden = !latest(name);
    }
    for (const button of dialog.querySelectorAll("[data-entry]")) {
      const id = button.dataset.entry;
      button.setAttribute("aria-pressed",String(id === pageId));
      button.querySelector(".book-diamond").textContent = sections[section].owns(id) ? "◆" : "◇";
      button.querySelector(".chronicle-stamp").hidden = !unread(section,id);
    }
  }

  function selectSection(name,id) {
    section = name;
    pageId = id || latest(name)?.id || sections[name].entries[0].id;
    const book = dialog.querySelector(".book");
    book.setAttribute("aria-labelledby","book-tab-" + name);
    const aside = book.querySelector("aside");
    aside.innerHTML = sections[name].entries.map(item => {
      const label = name === "hunt" ? item.title.split(" · ").at(-1) : item.title;
      return `<button data-entry="${item.id}"><span class="book-diamond" aria-hidden="true"></span><span>${label}</span><span class="chronicle-stamp">新</span></button>`;
    }).join("");
    aside.onclick = event => {
      const button = event.target.closest("[data-entry]");
      if (!button) return;
      if (pageId !== button.dataset.entry) {
        pageId = button.dataset.entry;
        renderPage();
      }
      refreshIndicators();
      markRead();
    };
    renderPage();
    refreshIndicators();
    aside.querySelector('[aria-pressed="true"]').scrollIntoView({block:"nearest",inline:"nearest"});
  }

  Game.collection = id => {
    const initial = Object.hasOwn(records,id) ? {section:"city",id} : latest() || {section:"city",id:"trade"};
    const tabs = Object.entries(sections).map(([key,{title}]) =>
      `<button role="tab" id="book-tab-${key}" aria-controls="book-panel" data-book-tab="${key}">${title} <small></small><i class="book-tab-dot" aria-label="有新收录" hidden></i></button>`).join("");
    Game.panel("汴京见闻录",`<div class="book-tabs" role="tablist" aria-label="见闻录分栏">${tabs}</div>
      <div class="book" id="book-panel" role="tabpanel"><aside aria-label="条目"></aside>
        <article tabindex="0" aria-labelledby="chronicle-entry-title"></article></div>`,
      Game.state.delivered ? [Game.choice("查看结算",Game.summary),Game.choice("继续逛逛",Game.close,true)] : [],
      {style:"chronicle field-book"});
    const article = dialog.querySelector(".book article");
    article.addEventListener("focusin",markRead);
    article.addEventListener("pointerdown",markRead);
    article.onclick = markRead;
    article.onwheel = event => { if (event.deltaY) markRead(); };
    const tablist = dialog.querySelector(".book-tabs");
    dialog.querySelector("#heading").after(tablist);
    const tabsList = [...tablist.children];
    tablist.onclick = event => {
      const tab = event.target.closest("button");
      if (tab && section !== tab.dataset.bookTab) selectSection(tab.dataset.bookTab);
    };
    tablist.onkeydown = event => {
      const index = tabsList.indexOf(event.target);
      const n = tabsList.length;
      const to = {ArrowLeft:(index+n-1)%n,ArrowRight:(index+1)%n,Home:0,End:n-1}[event.key];
      if (to === undefined || index < 0) return;
      event.preventDefault();
      tabsList[to].focus();
      selectSection(tabsList[to].dataset.bookTab);
    };
    selectSection(initial.section,initial.id);
    dialog.querySelector('[role="tab"][aria-selected="true"]').focus({preventScroll:true});
    if (Object.hasOwn(records,id)) markRead();
  };
  Game.refreshChronicleButton();
})();
