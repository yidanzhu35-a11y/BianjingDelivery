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
      hint: "查看食店的招牌",
      asset: "scenes/shop",
      body: "北宋时期，东京逐步突破封闭的坊市与宵禁旧制，商铺得以临街设肆、占道“侵街”，日常饮食消费也日益依赖街市供给。据《东京梦华录》记载，汴京闹市“夜市直至三更尽，才五更又复开张”，不少市井经纪之家亦“往往只于市店旋置饮食，不置家蔬”。",
      historicalSource: "（宋）孟元老《东京梦华录》卷三《马行街铺席》（坊市夜市与市店饮食）"
    },
    drink: {
      title: "宋代茶饮",
      hint: "在街市跟周娘子点成一盏茶",
      asset: "cast/zhou",
      body: "宋代茶饮已深入朝野日用，既位列寻常百姓的生活必需，亦是关乎茶税与“以茶易马”的战略物资。当时主流多行“点茶法”，将团饼茶碾末入盏、分次注水，再以茶匙或茶筅击拂出绵密白沫，时人常借“斗茶”比拼汤色与沫饽持久度。北宋蔡襄《茶录》记载：“茶色白，宜黑盏，建安所造者绀黑，纹如兔毫”，建窑黑釉盏因而备受推崇。汴京街市间，既有供人歇脚叙谈的茶坊，路畔亦常见支伞设座的茶摊，以及售卖花果草本“饮子”的小摊，尽显宋代市井茶风之盛。",
      historicalSource: "赵佶《大观茶论·点》、蔡襄《茶录》、孟元老《东京梦华录》、《宋史·食货志》。七汤体验参考温州博物馆宋式点茶示范。",
      extraHint: "也可以查看街市左侧茶壶，读完后合上。"
    },
    river: {
      title: "虹桥与汴河",
      hint: "走上虹桥",
      asset: "scenes/market",
      body: "仁宗庆历年间，宿州知州陈希亮见当地汴河旧桥常损官舟、害人命，便效法青州飞桥造法，跨汴河修建无柱飞桥。据《宋史·陈希亮传》等史料记载，宋仁宗下诏赐缣褒奖，并将此法推广至京畿到泗州的汴河沿线，“至今沿汴皆飞桥，为往来之利，俗曰虹桥”",
      historicalSource: "（元）脱脱等《宋史·陈希亮传》",
      extraHint: "在虹桥选择「听船工说话」，读完对话。"
    },
    fruit: {
      title: "宋代果品",
      hint: "在虹桥帮阿福配齐两家的食单",
      asset: "props/steamed",
      illustrationNote: "蒸梨枣插画据食名绘制，器皿与摆盘为游戏创作。",
      body: "同一份梨，留给街坊还是送上远船？孟元老笔下，北宋汴京有专门买卖果木的果子行，巷子里还有人卖蒸梨枣。换到南宋江南，临安的食单把梨肉、枣圈列入干果子，市面上还有蜜金桃。切开晾干，或拿蜜糖煎渍，果子的滋味变了，也更经得起远路。阿福这一担，借了两地的吃法来配货。每格算一份，数量是游戏里的约定。",
      historicalSource: "孟元老《东京梦华录》卷三、周密《武林旧事》卷九、《繁胜录》。参阅葛一《宋代江南的水果产业》第 50 页。"
    },
    jobs: {
      title: "汴京百业",
      hint: "把馒头送到客人手中",
      asset: "scenes/tea",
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
  const complete = () => Game.state.unlocked.length === total;
  Game.refreshChronicleButton = () => {
    const progress = Game.chronicleProgress();
    if (count.textContent !== progress) count.textContent = progress;
    dot.hidden = Game.state.chronicleNew.length === 0;
    count.toggleAttribute("data-chronicle-complete",complete());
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
    if (complete()) Game.showChronicleArrival(records[id].title,true);
    else if (!dialog.open) Game.toast("见闻录收录 · " + records[id].title);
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
      Game.showChronicleArrival(records[id].title,complete());
    });
    return true;
  };

  function showCollection(id) {
    const {unlocked,chronicleNew} = Game.state;
    const {title,hint,asset,body,historicalSource,extraHint,illustrationNote} = records[id];
    const entries = Object.entries(records).map(([key,{title:name}]) =>
      `<button data-entry="${key}" aria-pressed="${key===id}">${unlocked.includes(key) ? "◆" : "◇"}　${name}${chronicleNew.includes(key) ? '<span class="chronicle-stamp">新</span>' : ""}</button>`);
    const reference = historicalSource ? `<small class="chronicle-reference"><b>史料参照：</b>${historicalSource}</small>` : "";
    const illustration = DEFAULT_ILLUSTRATION_REFERENCE;
    const credit = illustrationNote ? `<small class="chronicle-credit">${illustrationNote}</small>` :
      `<small class="chronicle-credit"><b>${illustration.label}</b><a class="chronicle-illustration-link" href="${illustration.url}" target="_blank" rel="noopener noreferrer" title="${illustration.title}">${illustration.text}</a></small>`;
    const metadata = `<div class="chronicle-meta">${reference}${credit}</div>`;
    const page = unlocked.includes(id) ?
      `<img src="assets/${asset}.webp" alt="${title}游戏插画"><p class="chronicle-history">${body}</p>${metadata}` :
      `<p>尚未收录</p><p>寻访提示 · ${hint}</p>${extraHint ? `<p>${extraHint}</p>` : ""}`;
    Game.panel("汴京见闻录　" + Game.chronicleProgress(" / "),`
      <div class="book"><aside>${entries.join("")}</aside><article data-page="${id}" tabindex="0" aria-labelledby="chronicle-entry-title"><h3 id="chronicle-entry-title">${title}</h3>${page}</article></div>`,
      Game.state.delivered ? [Game.choice("查看结算",Game.summary),Game.choice("继续逛逛",Game.close,true)] : [],
      {style:"chronicle"});
    dialog.querySelector(".chronicle-illustration-link")?.addEventListener("click",event => event.stopPropagation());
    for (const button of dialog.querySelectorAll("[data-entry]")) {
      button.onclick = () => Game.collection(button.dataset.entry);
    }
  }

  Game.collection = id => {
    const {chronicleNew} = Game.state;
    if (!Object.hasOwn(records,id)) {
      showCollection("trade");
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
