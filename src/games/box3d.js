/* 3D 食盒查看器：任意角度旋转 / 缩放，点击盒盖与抽屉开合，拾取三片碎纸。
 * 依赖全局 THREE / GLTFLoader / OrbitControls（vendor/three-bundle.js，普通脚本引入，兼容 file://）。
 * 模型优先走相对路径 fetch；file:// 下动态加载 vendor/shihhe-glb.js（base64 内联）兜底。
 */
(() => {
  const { toast } = Game;
  const $ = sel => document.querySelector(sel);

  const MODEL_URL = "art/双层食盒3d.glb";
  const B64_URL = "vendor/shihhe-glb.js";
  const SCALE = 2.4;
  const LID_OPEN = -1.95;      // 盖子绕后铰链向后翻开的角度（弧度）
  const DRAWER_OPEN = 0.28;     // 抽屉沿 +Z 拉出的距离（模型原始单位）
  const LID_REVEAL = -0.7;      // 盖子翻开超过该角度后，上层碎片出现
  const DRAWER_REVEAL = 0.12;   // 抽屉拉出超过该距离后，下层碎片出现
  // reveal: always=盒顶外露；lid=开盖后上层内；drawer=拉抽屉后第二层内
  const FRAGMENTS = [
    { key: "top",   text: "二",     pos: [0, 0.635, 0.13], parent: "box",    size: 0.18,  reveal: "always" },
    { key: "upper", text: "枚，勿", pos: [0, 0.39, 0.03],  parent: "box",    size: 0.16,  reveal: "lid" },
    { key: "lower", text: "姜",    pos: [0, 0.10, 0.02],  parent: "drawer", size: 0.155, reveal: "drawer" }
  ];

  let viewer = null;
  const fragmentFont = size => `700 ${size}px ${getComputedStyle(document.querySelector("#box3d")).fontFamily}`;

  function paperTexture(text) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 160;
    const x = c.getContext("2d");
    x.clearRect(0, 0, 256, 160);
    x.beginPath();
    const p = [[20, 22], [118, 12], [236, 26], [244, 118], [226, 146], [118, 150], [24, 138], [12, 72]];
    x.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) x.lineTo(p[i][0], p[i][1]);
    x.closePath();
    const g = x.createLinearGradient(0, 0, 256, 160);
    g.addColorStop(0, "#f8ecc8"); g.addColorStop(1, "#e6cd96");
    x.fillStyle = g; x.fill();
    x.lineWidth = 5; x.strokeStyle = "#8a6a3a"; x.stroke();
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(120,85,40,${0.05 + Math.random() * 0.08})`;
      x.beginPath();
      x.arc(30 + Math.random() * 196, 25 + Math.random() * 110, 2 + Math.random() * 5, 0, 7);
      x.fill();
    }
    x.fillStyle = "#3a2410";
    x.font = fragmentFont(text.length > 2 ? 58 : 78);
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(text, 128, 84);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function glowTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,232,165,0.95)");
    g.addColorStop(0.35, "rgba(255,200,100,0.5)");
    g.addColorStop(1, "rgba(255,180,80,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function loadModelBuffer() {
    // http(s) 环境直接 fetch 二进制；file:// 下 XHR 被拦，改用 base64 内联脚本兜底。
    if (location.protocol === "file:") {
      return new Promise((resolve, reject) => {
        if (window.SHIHE_GLB_B64) return resolve(window.SHIHE_GLB_B64);
        const s = document.createElement("script");
        s.src = B64_URL;
        s.onload = () => resolve(window.SHIHE_GLB_B64);
        s.onerror = () => reject(new Error("模型兜底脚本加载失败"));
        document.head.appendChild(s);
      }).then(b64 => {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
      });
    }
    return fetch(MODEL_URL).then(r => {
      if (!r.ok) throw new Error("模型加载失败 " + r.status);
      return r.arrayBuffer();
    });
  }

  function createViewer() {
    const overlay = document.createElement("div");
    overlay.id = "box3d";
    overlay.hidden = true;
    overlay.innerHTML = `
      <canvas id="box3d-canvas"></canvas>
      <div class="box3d-bar">
        <div class="box3d-title">检查食盒 · 找齐三片碎纸 <span id="box3d-count">0 / 3</span></div>
        <button class="panel-close" id="box3d-close" aria-label="关闭">×</button>
      </div>
      <div class="box3d-controls">
        <button id="box3d-lid">掀开盒盖</button>
        <button id="box3d-drawer">拉开抽屉</button>
      </div>
      <div class="box3d-tip">拖动旋转 · 滚轮缩放 · 点击盒盖 / 抽屉开合 · 点击发光碎纸拾取</div>
      <div class="box3d-tooltip" hidden></div>
      <div class="box3d-loading"><span class="box3d-spinner"></span>正在打开食盒…</div>`;
    document.body.appendChild(overlay);

    const canvas = overlay.querySelector("#box3d-canvas");
    const lidBtn = overlay.querySelector("#box3d-lid");
    const drawerBtn = overlay.querySelector("#box3d-drawer");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3eee3);
    const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.01, 100);
    camera.position.set(3.1, 2.15, 3.9);

    scene.add(new THREE.HemisphereLight(0xfff8ec, 0x8a7a5c, 1.15));
    const keyLight = new THREE.DirectionalLight(0xfff2dd, 2.4);
    keyLight.position.set(4.5, 6.5, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -3; keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 3; keyLight.shadow.camera.bottom = -3;
    keyLight.shadow.bias = -0.0004; keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.75);
    fillLight.position.set(-5, 3, -3.5); scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xffe2b8, 0.9);
    rimLight.position.set(-2.5, 4.5, -6); scene.add(rimLight);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(8, 72),
      new THREE.ShadowMaterial({ opacity: 0.2 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.62, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.update();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const tooltip = overlay.querySelector(".box3d-tooltip");
    const state = {
      lidOpen: false, drawerOpen: false,
      lid: null, drawer: null, model: null,
      fragments: [],
      raf: 0, clock: new THREE.Clock(), disposed: false,
      downX: 0, downY: 0, downTime: 0
    };

    function setPointer(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function findKind(obj) {
      let o = obj;
      while (o) {
        if (o.userData && o.userData.kind) return o.userData.kind;
        o = o.parent;
      }
      return null;
    }

    function findFragmentGroup(obj) {
      let o = obj;
      while (o) {
        if (o.userData && o.userData.kind === "fragment") return o;
        o = o.parent;
      }
      return null;
    }

    function pick(event) {
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      // 所有碎片都挂在 model 树下（top/upper 挂 model，lower 挂 drawer），只检测 model。
      const hits = state.model ? raycaster.intersectObject(state.model, true) : [];
      for (const hit of hits) {
        const kind = findKind(hit.object);
        if (kind === "fragment") {
          // 光晕 Sprite 只做视觉，不参与点击，避免大光晕挡住盒盖/抽屉。
          if (hit.object.isSprite) continue;
          const fg = findFragmentGroup(hit.object);
          const frag = state.fragments.find(f => f.group === fg);
          // three 的 Raycaster 不跳过 invisible 对象，这里手动过滤：
          // 未收集、当前可见、且不在拾取动画中才可点。
          if (frag && !frag.collected && !frag.anim && frag.group.visible) return { type: "fragment", frag };
          continue;
        }
        if (kind === "lid") return { type: "lid" };
        if (kind === "drawer") return { type: "drawer" };
      }
      return null;
    }

    // 测试/调试用：把某个碎片或开合部件的世界坐标投影成视口像素坐标。
    function screenPos(key) {
      if (!state.model) return null;
      let target = null;
      if (key === "lid" && state.lid) {
        target = new THREE.Box3().setFromObject(state.lid).getCenter(new THREE.Vector3());
      } else if (key === "drawer" && state.drawer) {
        target = new THREE.Box3().setFromObject(state.drawer).getCenter(new THREE.Vector3());
      } else {
        const f = state.fragments.find(f => f.key === key);
        if (!f || f.collected || !f.group.visible) return null;
        target = f.group.getWorldPosition(new THREE.Vector3());
      }
      if (!target) return null;
      const v = target.project(camera);
      const rect = canvas.getBoundingClientRect();
      return {
        x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
        behind: v.z > 1
      };
    }

    function showTooltip(text, event) {
      if (!text) { tooltip.hidden = true; return; }
      tooltip.textContent = text;
      tooltip.hidden = false;
      const rect = overlay.getBoundingClientRect();
      tooltip.style.left = (event.clientX - rect.left + 14) + "px";
      tooltip.style.top = (event.clientY - rect.top + 14) + "px";
    }

    function syncButtons() {
      lidBtn.textContent = state.lidOpen ? "合上盒盖" : "掀开盒盖";
      drawerBtn.textContent = state.drawerOpen ? "推回抽屉" : "拉开抽屉";
      lidBtn.classList.toggle("on", state.lidOpen);
      drawerBtn.classList.toggle("on", state.drawerOpen);
    }

    function toggleLid() {
      state.lidOpen = !state.lidOpen;
      syncButtons();
      toast(state.lidOpen ? "掀开盒盖" : "合上盒盖");
    }
    function toggleDrawer() {
      state.drawerOpen = !state.drawerOpen;
      syncButtons();
      toast(state.drawerOpen ? "拉开下层抽屉" : "推回抽屉");
    }

    function collect(frag) {
      if (frag.collected) return;
      frag.collected = true;
      Game.state.scraps.push(frag.key);
      updateCount();
      frag.anim = { t: 0 };
      toast("找到一片碎纸　" + Game.state.scraps.length + " / 3");
      if (Game.state.scraps.length === 3) {
        setTimeout(() => {
          if (state.disposed) return;
          closeViewer();
          Game.puzzle();
        }, 800);
      }
    }

    function updateCount() {
      overlay.querySelector("#box3d-count").textContent = Game.state.scraps.length + " / 3";
    }

    function onPointerDown(event) {
      state.downX = event.clientX; state.downY = event.clientY; state.downTime = performance.now();
    }
    function onPointerUp(event) {
      const moved = Math.hypot(event.clientX - state.downX, event.clientY - state.downY);
      const dt = performance.now() - state.downTime;
      if (moved > 10 || dt > 1500) return; // 拖拽旋转 / 长按，不算点击
      const hit = pick(event);
      if (!hit) return;
      if (hit.type === "fragment") collect(hit.frag);
      else if (hit.type === "lid") toggleLid();
      else if (hit.type === "drawer") toggleDrawer();
    }
    function onPointerMove(event) {
      if (event.buttons) { tooltip.hidden = true; canvas.style.cursor = "grabbing"; return; }
      const hit = pick(event);
      canvas.style.cursor = hit ? "pointer" : "grab";
      if (!hit) return showTooltip("", event);
      if (hit.type === "fragment") showTooltip("拾取碎纸", event);
      else if (hit.type === "lid") showTooltip(state.lidOpen ? "合上盒盖" : "掀开盒盖", event);
      else if (hit.type === "drawer") showTooltip(state.drawerOpen ? "推回抽屉" : "拉开抽屉", event);
    }
    function onPointerLeave() { tooltip.hidden = true; }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    lidBtn.addEventListener("click", toggleLid);
    drawerBtn.addEventListener("click", toggleDrawer);

    function buildFragments(model) {
      const glowTex = glowTexture();
      for (const def of FRAGMENTS) {
        if (Game.state.scraps.includes(def.key)) continue; // 已拾取不再出现
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          map: paperTexture(def.text), transparent: true, alphaTest: 0.05,
          side: THREE.DoubleSide, roughness: 0.95, metalness: 0,
          emissive: 0x4a3210, emissiveIntensity: 0.35
        });
        mat.userData.baseOpacity = 1;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(def.size, def.size * 0.62), mat);
        group.add(mesh);
        const glowMat = new THREE.SpriteMaterial({
          map: glowTex, color: 0xffd27a, transparent: true,
          blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55
        });
        glowMat.userData.baseOpacity = 0.55;
        const glow = new THREE.Sprite(glowMat);
        glow.scale.set(def.size * 1.7, def.size * 1.7, 1);
        group.add(glow);
        group.userData.kind = "fragment";
        const parent = def.parent === "drawer" ? state.drawer : model;
        group.position.set(def.pos[0], def.pos[1], def.pos[2]);
        parent.add(group);
        // 内部碎片初始隐藏，等对应层打开后再出现。
        if (def.reveal !== "always") group.visible = false;
        state.fragments.push({
          key: def.key, reveal: def.reveal, group, mesh,
          baseY: def.pos[1], phase: Math.random() * Math.PI * 2,
          collected: false, anim: null
        });
      }
    }

    function animate() {
      if (state.disposed) return;
      state.raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, state.clock.getDelta());
      const t = state.clock.elapsedTime;
      const ease = 1 - Math.exp(-dt * 12); // 帧率无关的阻尼插值
      if (state.lid) {
        const target = state.lidOpen ? LID_OPEN : 0;
        state.lid.rotation.x += (target - state.lid.rotation.x) * ease;
      }
      if (state.drawer) {
        const target = state.drawerOpen ? DRAWER_OPEN : 0;
        state.drawer.position.z += (target - state.drawer.position.z) * ease;
      }
      for (const f of state.fragments) {
        if (f.anim) {
          f.anim.t += dt;
          const k = Math.min(1, f.anim.t / 0.45);
          f.group.scale.setScalar(1 - k * 0.9);
          f.group.position.y = f.baseY + k * 0.25;
          f.group.traverse(o => {
            if (o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              mats.forEach(m => {
                m.transparent = true;
                m.opacity = (m.userData.baseOpacity ?? 1) * (1 - k);
              });
            }
          });
          if (k >= 1) { f.group.visible = false; f.anim = null; }
          continue;
        }
        if (f.collected) { f.group.visible = false; continue; }
        // 按开合进度决定内部碎片是否可见。
        let revealed = true;
        if (f.reveal === "lid") revealed = !!state.lid && state.lid.rotation.x < LID_REVEAL;
        else if (f.reveal === "drawer") revealed = !!state.drawer && state.drawer.position.z > DRAWER_REVEAL;
        f.group.visible = revealed;
        if (!revealed) continue;
        f.group.position.y = f.baseY + Math.sin(t * 2.2 + f.phase) * 0.012;
        // 纸片始终面向相机，保证文字可读；轻微摆动增加灵动感。
        f.group.quaternion.copy(camera.quaternion);
        f.group.rotateZ(Math.sin(t * 1.6 + f.phase) * 0.12);
      }
      controls.update();
      renderer.render(scene, camera);
    }

    function onResize() {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    }
    addEventListener("resize", onResize);

    function dispose() {
      state.disposed = true;
      cancelAnimationFrame(state.raf);
      removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      lidBtn.removeEventListener("click", toggleLid);
      drawerBtn.removeEventListener("click", toggleDrawer);
      controls.dispose();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            for (const key in m) {
              const v = m[key];
              if (v && v.isTexture) v.dispose();
            }
            m.dispose();
          });
        }
      });
      renderer.dispose();
      overlay.remove();
      viewer = null;
    }

    function open() {
      overlay.hidden = false;
      updateCount();
      syncButtons();
      const loading = overlay.querySelector(".box3d-loading");
      loading.style.display = "flex";
      Game.syncTextFonts?.();
      const fontReady = document.fonts.load(fragmentFont(58),"二枚，勿姜").catch(() => {});
      Promise.all([loadModelBuffer(),fontReady]).then(([buffer]) => {
        if (state.disposed) return;
        new GLTFLoader().parse(buffer, "", gltf => {
          if (state.disposed) return;
          const model = gltf.scene;
          model.scale.setScalar(SCALE);
          model.traverse(o => {
            if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
            if (o.name === "Lid") { state.lid = o; o.userData.kind = "lid"; }
            if (o.name === "LowerDrawer") { state.drawer = o; o.userData.kind = "drawer"; }
          });
          state.model = model;
          scene.add(model);
          const box = new THREE.Box3().setFromObject(model);
          ground.position.y = box.min.y - 0.002;
          buildFragments(model);
          loading.style.display = "none";
          state.clock.start();
          animate();
        }, err => {
          console.error(err);
          loading.innerHTML = "食盒模型解析失败，请刷新重试。";
        });
      }).catch(err => {
        console.error(err);
        loading.innerHTML = "食盒模型加载失败。<br>若直接双击打开，请确认 vendor 目录与 art 目录完整。";
      });
    }

    overlay.querySelector("#box3d-close").onclick = closeViewer;
    return { open, dispose, state, screenPos, camera, renderer };
  }

  function closeViewer() {
    if (viewer) viewer.dispose();
    Game.box3dViewer = null;
  }

  Game.box3d = () => {
    if (viewer) { viewer.dispose(); }
    // 打开 3D 查看器前关闭当前对话/面板，避免 dialog 遮罩拦截 3D 点击。
    const dlg = document.querySelector("dialog");
    if (dlg && dlg.open) dlg.close();
    viewer = createViewer();
    Game.box3dViewer = viewer;
    viewer.open();
  };
  Game.closeBox3d = closeViewer;
})();
