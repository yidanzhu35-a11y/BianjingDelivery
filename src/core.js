"use strict";
// Classic scripts share one namespace so the game also runs over file://.
const Game = {
  scenes: {},
  route: ["shop", "market", "bridge", "tea"],
  reset() {
    this.state = {
      location: 0, coins: 5, order: false, read: false,
      scraps: [], assembled: [], across: false, packing: { moves: [], selected: null }, mark: false,
      witnesses: {}, recipient: "", evidence: [], unlocked: [], delivered: false
    };
  },
  image(name, folder = "props") {
    return "assets/" + folder + "/" + name + ".webp";
  },
  choice(label, action, primary = false) {
    return { label, action, primary };
  },
  close() {
    document.querySelector("dialog").close();
    Game.refresh();
  },
  panel(title, html, choices = [], options = {}) {
    const dialog = document.querySelector("dialog");
    dialog.className = options.style || "";
    dialog.oncancel = event => {
      event.preventDefault();
      if (!options.locked) Game.close();
    };
    dialog.innerHTML = `
      <h2 id="heading">${title}</h2>
      <div class="content">${html}</div>
      <div class="actions"></div>`;
    if (!options.locked) {
      const exit = document.createElement("button");
      exit.className = "exit";
      exit.textContent = "×";
      exit.ariaLabel = "关闭";
      exit.onclick = Game.close;
      dialog.append(exit);
    }
    for (const {label, action, primary} of choices) {
      const button = document.createElement("button");
      button.innerHTML = label;
      button.classList.toggle("primary", primary);
      button.onclick = action;
      dialog.querySelector(".actions").append(button);
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector("button")?.focus({preventScroll:true});
  },
  talk(actor, name, line, choices = [Game.choice("知道了", Game.close, true)], locked = false) {
    const portrait = actor ? `<img class="portrait" src="${Game.image(actor, "cast")}" alt="">` : "";
    Game.panel(name, portrait + "<p>" + line + "</p>", choices,
      {style: "talk" + (actor ? " illustrated" : ""), locked});
  },
  toast(message) {
    const output = document.querySelector("output");
    output.textContent = message;
    clearTimeout(Game.toastTimer);
    Game.toastTimer = setTimeout(() => output.textContent = "", 2800);
  },
  // The paper puzzle supports drag-and-drop as well as select-then-place.
  bindDrop(selector, accept) {
    const dialog = document.querySelector("dialog");
    for (const piece of dialog.querySelectorAll("[data-piece]")) {
      piece.draggable = true;
      piece.ondragstart = event => event.dataTransfer.setData("text/plain", piece.dataset.piece);
    }
    for (const target of dialog.querySelectorAll(selector)) {
      target.ondragover = event => event.preventDefault();
      target.ondrop = event => {
        event.preventDefault();
        const key = event.dataTransfer.getData("text/plain");
        const valid = [...dialog.querySelectorAll("[data-piece]")].some(el => el.dataset.piece === key);
        if (valid) accept(key, target.dataset.target);
      };
    }
  }
};
Game.reset();
