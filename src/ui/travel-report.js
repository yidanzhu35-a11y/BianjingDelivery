(() => {
  function makeReport(s) {
    const foods = BOOK_RECIPES.filter(dish => Game.unlockedFoods.has(dish.id));
    const hunts = SCROLL_HUNT_LEVELS.filter(level => Game.foundScrollHunts.has(level.id));
    const today = hunts.filter(level => s.travel.hunts.has(level.id));
    const tea = s.marketTeaPaid || s.diancha?.finished;
    const lines = ["你送出了两枚热气腾腾的羊肉小馒头"];
    if (tea) lines.push("在街市品尝了一盏宋茶");
    else if (s.travel.tea) lines.push("在街市茶摊读过了宋人的茶事");
    if (s.packing.completed) lines.push("帮货郎收拾了来自远方的果子");
    if (s.travel.foods.size >= 2) lines.push("在食店翻阅了汴京街头的宋食典故");
    if (today.length === 1) lines.push("还在千年前的画卷中找到了" + today[0].title.split(" · ").at(-1));
    if (today.length > 1) lines.push("还在千年前的《清明上河图》中寻得了 " + today.length + " 处大宋烟火");
    if (lines.length === 1) lines.push("冒雨穿行街市虹桥，准时把这份温情送到了收餐人手中");
    const ranks = [
      [foods.length >= 6 && hunts.length >= 3,"汴京美食家","认得席上的滋味，也认得画里的炊烟。"],
      [Game.chronicleComplete(),"市井百事通","从桥头到茶棚，街坊的掌故你都说得上来。"],
      [hunts.length >= 3,"虹桥寻味人","沿着画中人影，你寻回了汴河两岸的烟火。"],
      [tea || s.unlocked.includes("drink") || Game.unlockedFoods.has("song_diancha"),"点茶高手","小小一方茶盏，藏着你熟悉的汴京茶事。"],
      [foods.length >= 3 || hunts.length > 0,"汴京寻味人","一路走，一路看，你把汴京的滋味收入了手札。"],
      [true,"汴京小食客","两枚馒头送到时，食盒里还留着暖意。"]
    ];
    const [,rank,comment] = ranks.find(([earned]) => earned);
    const mantou = SHOP_MENU_DISHES.find(item => item.id === "mutton_mantou");
    return {
      name:s.playerName || DEFAULT_PLAYER_NAME, ...s.receipt, coins:s.coins,
      opening:"今日，" + (s.playerName || DEFAULT_PLAYER_NAME) + "在北宋汴京度过了一个雨天。",
      poem:lines.join("，") + "。", rank,comment,
      stamps:hunts.map(level => level.stamp), portrait:Game.image("front","cast"),
      pictures:[{image:mantou.image,title:mantou.title},...foods.filter(dish =>
        dish !== mantou && dish.card.image).slice(0,2).map(dish => ({image:dish.card.image,title:dish.title}))],
      stats:[["送达订单",Number(s.delivered) + " 份"],["收录宋食",foods.length + " / " + BOOK_RECIPES.length],
        ["收集见闻",Game.chronicleProgress(" / ")],["发现画中细节",hunts.length + " / " + SCROLL_HUNT_LEVELS.length]]
    };
  }

  Game.summary = () => {
    if (!Game.state.delivered) return;
    const report = makeReport(Game.state);
    const dialog = document.querySelector("#game > dialog");
    Game.panel('汴京食游记 <small class="travel-seal">雨落汴京</small>',`
      <div class="travel-receipt"><span>收餐人：${report.recipient}</span><span>跑腿报酬：${report.reward} 文</span><span>送餐人：<b data-traveller></b></span><small>现有 ${report.coins} 文</small></div>
      <div class="travel-spread"><img class="travel-hero" src="${report.portrait}" alt="送餐姑娘">
        <div class="travel-foods">${report.pictures.map(p => `<figure><img src="${p.image}" alt="${p.title}"><figcaption>${p.title}</figcaption></figure>`).join("")}</div></div>
      <div class="travel-poem"><p></p><p>${report.poem}</p></div>
      <dl class="travel-stats">${report.stats.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
      <strong class="travel-rank">获得称号「${report.rank}」</strong><p class="travel-comment">${report.comment}</p>
      <div class="travel-stamps">${report.stamps.map(stamp => `<span class="travel-seal">${stamp}</span>`).join("")}</div>
      <p class="travel-status" role="status"></p>`,
      [Game.choice("保存游历手札",save,true),Game.choice("继续探索",Game.close)],{style:"travel-report"});
    dialog.querySelector("[data-traveller]").textContent = report.name;
    dialog.querySelector(".travel-poem p").textContent = report.opening;
    const button = dialog.querySelector(".actions .primary");
    const status = dialog.querySelector(".travel-status");
    async function save() {
      if (button.disabled) return;
      Game.playWoodClick("stamp");
      button.disabled = true;
      status.textContent = "正在绘制手札……";
      try {
        const blob = await Game.drawTravelPoster(report);
        if (!button.isConnected || !dialog.open) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "汴京食游记_" + (report.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,"").trim() || DEFAULT_PLAYER_NAME) + ".png";
        // Browsers give the page no acknowledgement for an automatic download.
        // Keep the same PNG available to long-press or save from the preview.
        const preview = document.createElement("dialog");
        preview.className = "travel-preview";
        preview.setAttribute("aria-label","游历手札海报");
        preview.innerHTML = '<img alt="汴京食游记纪念海报"><p>右键或长按图片保存</p><button type="button">合上</button>';
        preview.querySelector("img").src = url;
        document.body.append(preview);
        preview.showModal();
        preview.querySelector("button").onclick = () => preview.close();
        preview.addEventListener("close",() => {
          preview.remove();
          setTimeout(() => URL.revokeObjectURL(url),30000);
          button.focus({preventScroll:true});
        },{once:true});
        status.textContent = "";
        if ("download" in link) {
          document.body.append(link);
          try {
            link.click();
            Game.toast("已保存游历手札海报！");
            preview.querySelector("p").textContent = "已保存游历手札海报！也可右键或长按图片保存";
          } finally { link.remove(); }
        }
      } catch {
        status.textContent = "手札暂未保存，请再试一次。";
      } finally { button.disabled = false; }
    }
  };
})();
