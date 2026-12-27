(() => {
  const dialog = document.querySelector("dialog");
  const world = document.querySelector("#world");
  let advance;

  // Anchor percentages stay aligned with the scene when the window resizes.
  function anchor(actor, bubble) {
    const speaker = actor === "front" ? world.querySelector(".player") :
      world.querySelector('[data-actor="' + actor + '"]');
    const bounds = world.getBoundingClientRect();
    const rect = speaker?.getBoundingClientRect();
    const x = rect ? (rect.left + rect.width / 2 - bounds.left) / bounds.width * 100 : 50;
    const y = rect ? (rect.top - bounds.top) / bounds.height * 100 : 47;
    const left = Math.max(2, Math.min(60, x - (x > 50 ? 25 : 13)));
    bubble.style.left = left + "%";
    bubble.style.bottom = (100 - y + 3) + "%";
    bubble.style.setProperty("--tip", (x - left) + "cqw");
    bubble.classList.toggle("narration", !speaker);
  }

  Game.talk = (actor, name, lines, {next = Game.close, replies = [], locked = false, onClose} = {}) => {
    const script = (Array.isArray(lines) ? lines : [lines]).map(line => Game.formatDialogueText(line));
    function show(index) {
      const last = index === script.length - 1;
      const options = last ? replies : [];
      advance = options.length ? null : last ? next : () => show(index + 1);
      Game.panel(name, '<p aria-live="polite"></p>', options, {style:"speech",locked,onClose:last ? onClose : undefined});
      const bubble = document.createElement("div");
      bubble.className = "bubble";
      dialog.querySelector("p").textContent = script[index];
      bubble.append(...dialog.children);
      dialog.append(bubble);
      anchor(actor, bubble);
      if (!options.length) {
        bubble.classList.add("continue");
        dialog.focus();
      }
    }
    show(0);
  };

  dialog.addEventListener("click", event => {
    if (!dialog.classList.contains("speech") || !advance || !dialog.open) return;
    if (event.target.closest("button,.rv-root") || document.body.classList.contains("rv-commenting")) return;
    advance();
  });
  dialog.addEventListener("keydown", event => {
    if (!dialog.classList.contains("speech") || !advance || event.target.closest(".rv-root,button,[contenteditable]")) return;
    if ([" ", "Enter", "e", "E"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) advance();
    }
  });
})();
