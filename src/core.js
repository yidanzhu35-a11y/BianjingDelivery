"use strict";
const DEFAULT_PLAYER_NAME = "阿满";
const ALWAYS_ASK_NAME_ON_START = true;
const PLAYER_NAME_STORAGE_KEY = "game_player_name";
const MAX_PLAYER_NAME_LENGTH = 6;
let afterPanelClose;

// Classic scripts share one namespace so the game also runs over file://.
const Game = {
  scenes: {},
  route: ["shop", "market", "bridge", "tea"],
  reset(playerName = DEFAULT_PLAYER_NAME) {
    this.state = {
      playerName, travel:{foods:new Set(), hunts:new Set(), tea:false},
      location: 0, coins: 5, order: false, read: false,
      scraps: [], assembled: [], across: false, packing: { moves: [], selected: null, completed: false }, mark: false,
      unread: [], witnesses: {}, recipient: "", evidence: [], unlocked: [], chronicleNew: [], delivered: false
    };
    this.restoreChronicle?.();
  },
  image(name, folder = "props") {
    return "assets/" + folder + "/" + name + ".webp";
  },
  formatDialogueText(text, playerName = Game.state.playerName) {
    return text.replaceAll("{{playerName}}", () => hasDialogueNameGlyphs(playerName) ? playerName : "姑娘");
  },
  choice(label, action, primary = false) {
    return { label, action, primary };
  },
  close() {
    const dialog = document.querySelector("dialog");
    const onClose = dialog.open ? afterPanelClose : undefined;
    afterPanelClose = undefined;
    dialog.close();
    Game.refresh();
    onClose?.();
    Game.maybeShowScrollHuntPrompt?.();
  },
  panel(title, html, choices = [], options = {}) {
    const dialog = document.querySelector("dialog");
    afterPanelClose = options.onClose;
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
      exit.className = "exit panel-close";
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
    Game.noteScrollHuntPanel?.(options.style);
    dialog.scrollTop = 0;
    dialog.querySelector("button")?.focus({preventScroll:true});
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
