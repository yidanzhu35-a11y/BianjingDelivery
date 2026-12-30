(() => {
  Game.attachKnowledgeImage = button => {
    const image = button.querySelector("img");
    button.title = "点击放大查看";
    button.setAttribute("aria-label","放大查看 " + image.alt);
    button.onclick = () => {
      const viewer = document.createElement("dialog");
      viewer.className = "knowledge-viewer";
      viewer.setAttribute("aria-label",image.alt);
      viewer.innerHTML = `
        <div class="knowledge-viewer-tools">
          <p></p>
          <button type="button" class="knowledge-viewer-size" aria-pressed="false">原图大小</button>
          <button type="button" class="knowledge-viewer-close panel-close" aria-label="关闭大图">×</button>
        </div>
        <div class="knowledge-viewer-stage" tabindex="0" aria-label="图片查看区域">
          <img draggable="false">
        </div>`;
      const largeImage = viewer.querySelector("img");
      largeImage.src = image.currentSrc || image.src;
      largeImage.alt = image.alt;
      viewer.querySelector("p").textContent = image.alt;
      const stage = viewer.querySelector(".knowledge-viewer-stage");
      const size = viewer.querySelector(".knowledge-viewer-size");
      const close = viewer.querySelector(".knowledge-viewer-close");
      size.onclick = () => {
        const original = viewer.classList.toggle("original-size");
        size.setAttribute("aria-pressed",String(original));
        size.textContent = original ? "适应窗口" : "原图大小";
        if (original) {
          stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2,
            (stage.scrollHeight - stage.clientHeight) / 2);
        } else {
          stage.scrollTo(0,0);
        }
      };
      close.onclick = () => viewer.close();
      viewer.onclick = event => {
        if (event.target !== viewer) return;
        const bounds = viewer.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
      };
      viewer.addEventListener("close",() => {
        viewer.remove();
        if (button.isConnected) button.focus({preventScroll:true});
      },{once:true});
      document.body.append(viewer);
      viewer.showModal();
      close.focus({preventScroll:true});
    };
  };
})();
