(() => {
  const dialog = document.querySelector("dialog");

  function readSavedName() {
    try {
      const name = localStorage.getItem(PLAYER_NAME_STORAGE_KEY)?.trim() || "";
      return Array.from(name).length <= MAX_PLAYER_NAME_LENGTH ? name : "";
    } catch {
      return "";
    }
  }

  Game.choosePlayerName = start => {
    if (dialog.open && dialog.classList.contains("name-entry")) return;
    if (!ALWAYS_ASK_NAME_ON_START) {
      const savedName = readSavedName();
      if (savedName) {
        start(savedName);
        return;
      }
    }

    Game.panel("女主角起名", `
      <form class="name-form">
        <label for="player-name">姑娘初来汴京送食，请留个名字吧。</label>
        <input id="player-name" name="playerName" type="text" autocomplete="off" aria-describedby="name-hint">
        <p id="name-hint">可输入 1 到 ${MAX_PLAYER_NAME_LENGTH} 个字符</p>
        <div class="actions">
          <button type="submit" class="primary">启程</button>
          <button type="button" class="use-default-name">使用默认名</button>
        </div>
      </form>`, [], {style:"name-entry",locked:true});

    const form = dialog.querySelector(".name-form");
    const input = form.querySelector("input");
    let composing = false;
    input.placeholder = DEFAULT_PLAYER_NAME;

    function limitInput() {
      const chars = Array.from(input.value.trimStart());
      if (chars.length > MAX_PLAYER_NAME_LENGTH) {
        input.value = chars.slice(0, MAX_PLAYER_NAME_LENGTH).join("");
      }
    }

    function confirmName(value) {
      if (dialog.classList.contains("name-closing")) return;
      const name = Array.from(value.trim()).slice(0, MAX_PLAYER_NAME_LENGTH).join("") || DEFAULT_PLAYER_NAME;
      try {
        localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
      } catch {
        // A restricted storage context can still play this session.
      }
      dialog.classList.add("name-closing");
      const fade = dialog.getAnimations().find(animation => animation.animationName === "name-entry-fade");
      if (fade) fade.finished.then(() => start(name), () => start(name));
      else start(name);
    }

    input.oninput = event => {
      if (!event.isComposing) limitInput();
    };
    input.oncompositionstart = () => { composing = true; };
    input.oncompositionend = () => {
      composing = false;
      limitInput();
    };
    form.onkeydown = event => {
      event.stopPropagation();
      if (event.target !== input || event.key !== "Enter" || composing || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!event.repeat) form.requestSubmit();
    };
    form.onkeyup = event => event.stopPropagation();
    form.onsubmit = event => {
      event.preventDefault();
      if (!composing) confirmName(input.value);
    };
    form.querySelector(".use-default-name").onclick = () => confirmName(DEFAULT_PLAYER_NAME);
    input.focus({preventScroll:true});
  };
})();
