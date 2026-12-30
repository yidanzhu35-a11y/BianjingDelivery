(() => {
  // An abridged, shared tea service. Rounds 1, 4 and 7 teach the pour.
  // The rest are topped up by Zhou while the player changes wrist action.
  const rounds = [
    {title:"温盏备茶",note:"我已把茶饼碾细，用茶罗筛过，兔毫盏也温好了。你来舀一匙茶末吧。"},
    {title:"调膏",action:"circle",range:[.22,.49],note:"头一汤只消一点水。把茶末调得像化开的胶，别留干粉。"},
    {title:"击拂",action:"beat",note:"我沿盏边添了水。手腕使些力，瞧，细珠子冒上来了！"},
    {title:"轻匀",action:"circle",note:"这一汤我来添。转腕放轻些，汤面会起一层细细的粟纹。"},
    {title:"生云",action:"circle",range:[.48,.78],note:"这回水多些，沿盏边下。把圈子放宽，让白沫连成一片。"},
    {title:"发乳",action:"beat",note:"水添好了。再快拂几下，茶色快被雪白的汤花盖住了。"},
    {title:"收沫",action:"spots",note:"这回我只添一点。哪处沫子粗，筅尖就在哪处轻轻拂。"},
    {title:"定汤",range:[.18,.43],note:"汤花已立住。最后略添些水，稀稠合宜就收手。"}
  ];
  const numerals = "一二三四五六七";
  const empty = () => ({
    round:0,mode:"scoop",progress:0,accurate:0,spots:[[-163,-90],[35,150],[117,-54]],
    finished:false,ink:[],example:false
  });
  const pourMs=2400;
  const clamp = v => Math.max(0,Math.min(1,v));

  Game.diancha = () => {
    const run = Game.state;
    if (!run.diancha || run.diancha.finished) run.diancha=empty();
    const s=run.diancha;
    Game.panel("七汤点茶",`
      <div class="tea-table">
        <canvas tabindex="0" role="button" aria-describedby="tea-instruction"></canvas>
        ${run.packing.completed ? `<img class="tea-side" src="${Game.image('steamed')}" alt="阿福送来的蒸梨枣">` : ""}
      </div>
      <section class="food-page">
        <div class="food-title"><span>周记</span></div>
        <div class="seven" aria-label="七汤进度">${[...numerals].map(n=>`<i>${n}</i>`).join("")}</div>
        <div class="tea-stage" aria-live="polite">
          <h3></h3><p class="tea-note"></p>
        </div>
        <div class="tea-zhou"><div><img src="${Game.image("zhou","cast")}" alt=""></div><b>周娘子</b></div>
        <div class="tea-guide">
          <b id="tea-instruction"></b>
          <div class="tea-meter" role="progressbar" aria-label="本步进度" aria-valuemin="0" aria-valuemax="100"><i></i></div>
          <div class="tea-feedback" role="status"></div>
        </div>
        <div class="food-tools">
          <button class="tea-extra" hidden>看娘子画虹桥</button>
          <button class="tea-clear" hidden>重新画</button>
          <button class="tea-act main">落茶末</button>
        </div>
      </section>`,[],{style:"food tea-game",onClose:dispose});
    const dialog=document.querySelector("dialog");
    const get=selector=>dialog.querySelector(selector);
    get(".food-title").append(get("h2"));
    const canvas=get("canvas");
    const button=get(".tea-act"), demo=get(".tea-extra"), clear=get(".tea-clear");
    const feedback=get(".tea-feedback"), meter=get(".tea-meter");
    const steps=[...dialog.querySelectorAll(".seven i")];
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view=Game.teaView(canvas,redraw);
    const active={water:0,tip:null,spin:0,trail:[]};
    let raf,held=null,disposed=false,lastPoint,edge,started;
    let arcStart=0,swept=0;
    const onTarget=()=>active.water>=active.range[0] && active.water<=active.range[1];
    function redraw() {
      if (disposed || !canvas.isConnected) return;
      view.draw(s,active,performance.now());
    }
    function release() {
      held=null;
      lastPoint=null;
      edge=0;
      active.tip=null;
      active.trail.length=0;
      if (s.mode==="pour") active.water=0;
    }
    function blur() {
      if(!held) return;
      release();
      cancelAnimationFrame(raf);
      if(s.progress===1) get("#tea-instruction").textContent="这一汤好了，轻点一下收筅";
      paint();
    }
    function dispose() {
      disposed=true;
      cancelAnimationFrame(raf);
      window.removeEventListener("blur",blur);
      if(s.finished) Game.unlockChronicle("drink",document.querySelector('[data-actor="zhou"]'));
    }
    window.addEventListener("blur",blur);

    function paint() {
      const pouring=s.mode==="pour" || s.mode==="auto";
      const amount=pouring ? active.water : s.progress;
      meter.firstElementChild.style.width=amount*100+"%";
      meter.setAttribute("aria-valuenow",Math.round(amount*100));
      if (s.mode==="pour") {
        const msg=onTarget()?"正好，松手！":active.water>active.range[1]?"水多了，快收手。":
          active.water ? "再添一些……" : "按住盏面或下方按钮，也可按空格。";
        if (feedback.textContent!==msg) feedback.textContent=msg;
        meter.classList.toggle("right",onTarget());
      }
      redraw();
    }
    function refresh(message) {
      const {round,mode,finished,poor}=s;
      const info=rounds[round];
      active.range=info.range;
      steps.forEach((step,i)=>{
        step.className=finished || i+1<round?"complete":i+1===round?"current":"";
        if(step.className==="current") step.setAttribute("aria-current","step");
        else step.removeAttribute("aria-current");
      });
      const title=finished?(poor?"水痕初露":"汤花咬盏"):(round?numerals[round-1]+"汤 · ":"")+info.title;
      get("h3").textContent=title;
      get(".tea-note").textContent=finished ? (poor?
        "瞧，白沫退开，露了一线水痕。下回在金线里收水，汤花就能贴得更久。" :
        "看盏边！汤花贴着黑釉，没露出水痕。这就叫「咬盏」。趁热尝一口？") :
        round===1 && mode==="circle" ? "这把竹刷叫茶筅（xiǎn）。转着手腕，把茶末调到像化开的胶一样匀。" : info.note;
      const [instruction,label,help]={
        scoop:["点一下盏面，落入茶末","投茶","黑釉衬白沫，盏边最容易看清水痕。"],
        pour:["按住注汤，白珠进入金段就松手","按住注汤",""],
        auto:["周娘子正沿盏边添汤","添汤中","先停筅，等水落定。"],
        circle:[round===4?"贴着虚线，缓缓绕大圈":"按住盏面，沿虚线画圈","转动茶筅","顺逆皆可，也可点按下方按钮。"],
        beat:["按住横向来回拖动，击出汤花","击拂一次","来回越过盏心，也可逐次点按下方按钮。"],
        spots:["轻点盏中三处粗沫","轻拂一处","用筅尖收细，别把汤花打散。"],
        done:["水丹青 · 蘸茶膏在盏里作画","品茶","在白沫上自由落笔，或看看娘子的虹桥。"]
      }[mode];
      canvas.dataset.mode=mode;
      canvas.setAttribute("aria-label",finished?"在茶沫上画画":instruction);
      get("#tea-instruction").textContent=instruction;
      button.textContent=label;
      button.setAttribute("aria-disabled",mode==="auto");
      demo.hidden=!finished;
      clear.hidden=!finished;
      meter.hidden=finished || !round;
      meter.className="tea-meter";
      if(mode==="pour") {
        meter.classList.add("aim");
        meter.style.setProperty("--start",info.range[0]*100+"%");
        meter.style.setProperty("--end",info.range[1]*100+"%");
      }
      feedback.textContent=message || help;
      paint();
    }
    function enter(round) {
      release();
      active.water=0;
      s.round=round;
      s.progress=0;
      s.mode=rounds[round].range?"pour":"auto";
      refresh();
      if(s.mode==="auto") {
        started=performance.now();
        raf=requestAnimationFrame(flow);
      }
    }
    function flow(now) {
      if(disposed || !canvas.isConnected) return;
      const auto=s.mode==="auto";
      active.water=clamp((now-started)/(auto?(reduced?1:720):pourMs));
      paint();
      if (active.water<1) raf=requestAnimationFrame(flow);
      else if(auto) {
        s.mode=rounds[s.round].action;
        refresh();
      }
    }
    function stopPour() {
      cancelAnimationFrame(raf);
      active.water=clamp((performance.now()-started)/pourMs);
      const amount=active.water;
      const good=onTarget();
      release();
      if(amount<.08 || amount>active.range[1]+.16) {
        paint();
        feedback.textContent=amount<.08?"要按住一会儿，白珠到金段再松手。":"这汤多了，重试这一注就好。";
        return;
      }
      if(good) s.accurate++;
      if(s.round===7) {
        s.poor=s.accurate<2;
        s.mode="done";
        s.finished=true;
        Game.collectFood("song_diancha");
      } else s.mode=rounds[s.round].action;
      refresh(s.finished?null:good?"水量正好，趁热运筅。":"水量稍偏，下一汤看准金段。");
    }
    function work(value) {
      s.progress=clamp(s.progress+value);
      if(!reduced) active.spin+=value*1.3;
      if(s.progress>.999) {
        s.progress=1;
        if(!held) return enter(s.round+1);
        active.tip=null;
        active.trail.length=0;
        get("#tea-instruction").textContent="这一汤好了，松手收筅";
        feedback.textContent=rounds[s.round+1].range ? "下一汤要重新按住注水。" : "收筅后，周娘子来添汤。";
      }
      paint();
    }
    function spot(point) {
      const index=point ? s.spots.findIndex(([x,y])=>Math.hypot(x-point[0],y-point[1])<69) : 0;
      if(index<0) { feedback.textContent="找一找盏里圈出的粗沫。";return; }
      s.spots.splice(index,1);
      work(1/3);
    }
    function move(point) {
      const [x,y]=point, radius=Math.hypot(x,y);
      if(s.finished) {
        const stroke=s.ink.at(-1);
        if(!stroke.length || Math.hypot(x-stroke.at(-1)[0],y-stroke.at(-1)[1])>3) stroke.push(point);
        return redraw();
      }
      if(radius>365) {lastPoint=null;return;}
      active.tip=point;
      active.trail.push(point);
      if (active.trail.length>18) active.trail.shift();
      const prev=lastPoint;
      lastPoint=point;
      if(s.mode==="circle" && prev) {
        const angle=Math.atan2(prev[0]*y-prev[1]*x,prev[0]*x+prev[1]*y);
        const target=s.round===1?103:s.round===3?148:202;
        if(radius>=target*.45 && radius<target*1.7 && Math.abs(angle)<1.3) {
          // Count the swept angle. Jittering back and forth in one spot
          // shouldn't replace the circular motion, in either direction.
          swept+=angle;
          return work(Math.max(0,arcStart+Math.abs(swept)/(Math.PI*1.95)-s.progress));
        }
        feedback.textContent="筅尖跟着虚线，绕盏心转。";
      }
      if(s.mode==="beat" && Math.abs(x)>77 && Math.abs(y)<170) {
        const side=Math.sign(x);
        if(edge && edge!==side) {edge=side;return work(1/5);}
        edge=side;
      }
      redraw();
    }
    // A press belongs to the step where it started. In particular, don't
    // start Zhou's next pour until the whisk has actually been lifted.
    function begin(id,p) {
      if(held || s.mode==="auto" || disposed) return;
      held={id,mode:s.mode,point:p};
      if(s.mode==="pour") {
        started=performance.now();
        raf=requestAnimationFrame(flow);
      } else if(p && (s.mode==="circle" || s.mode==="beat" || s.finished)) {
        if(s.finished) s.ink.push([]);
        arcStart=s.progress;
        swept=0;
        move(p);
      }
    }
    function end(id) {
      if(held?.id!==id || disposed) return;
      const {mode,point}=held;
      if(mode==="pour") return stopPour();
      release();
      if(mode==="scoop") return enter(1);
      if(mode==="spots") return spot(point);
      if(s.progress===1) return enter(s.round+1);
      if(!point) {
        if(s.finished) return Game.close();
        return work(mode==="beat"?1/5:.5);
      }
      redraw();
    }
    for(const el of [canvas,button]) {
      el.onpointerdown=event=>{
        if(event.button!==0 || !event.isPrimary || held || s.mode==="auto") return;
        const pt=el===canvas ? view.point(event) : null;
        if(pt && Math.hypot(...pt)>428 && s.mode!=="scoop") return;
        el.setPointerCapture(event.pointerId);
        begin(event.pointerId,pt);
      };
      el.onpointerup=event=>end(event.pointerId);
      el.onlostpointercapture=el.onpointercancel=event=>{if(held?.id===event.pointerId) blur();};
      el.oncontextmenu=event=>event.preventDefault();
      el.onkeydown=event=>{
        if(![" ","Enter"].includes(event.key)) return;
        event.preventDefault();
        if(!event.repeat) begin(event.key);
      };
      el.onkeyup=event=>end(event.key);
      el.onblur=()=>{ if(typeof held?.id==="string") blur(); };
    }
    canvas.onpointermove=event=>{
      if(held?.id===event.pointerId && s.progress<1 &&
        ["circle","beat","done"].includes(held.mode)) move(view.point(event));
    };
    button.onclick=event=>{
      if(event.detail || s.mode==="pour") return;
      begin("click");
      end("click");
    };
    demo.onclick=()=>{
      s.example=true;
      feedback.textContent="一弯虹桥，一叶小舟。你也来添几笔吧。";
      redraw();
    };
    clear.onclick=()=>{s.ink=[];s.example=false;refresh();};
    if(s.progress===1) enter(s.round+1);
    else if(s.mode==="auto") enter(s.round);
    else refresh();
    canvas.focus({preventScroll:true});
  };
})();
