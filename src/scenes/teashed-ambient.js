const TEASHED_SCENE_CONFIG = {
  TEASHED_DEBUG_MODE: false,
  groundFarY: 69,
  groundNearY: 88,
  minimapSafeX: 18,
  barks: {openingDelay:800, duration:3000, fade:200, rest:[2500,4000], waiterWeight:.5},
  XIAOMAN_STEAM_X: "94%",
  XIAOMAN_STEAM_Y: "20%",
  CHEN_SPARKLE_X: "55%",
  CHEN_SPARKLE_Y: "36%",
  actors: {
    liu: {
      placement:{x:24,y:73,baseScale:.88},
      breathScale:1.024,
      calm:{breathDuration:2100,swayDuration:5300,swayLeft:0,swayRight:0},
      idleGesture:{
        interval:[4000,6000], duration:350,
        poses:[
          {at:0,y:0,scale:1}, {at:.39,y:2.6,scale:.978},
          {at:.73,y:-.8,scale:1.012}, {at:1,y:0,scale:1}
        ]
      },
      lines:[
        "哎……这一船货可算扛完了。",
        "坐着歇歇，再去扛下一箱。",
        "方才船上那几位在说什么呢？"
      ]
    },
    xu: {
      placement:{x:39,y:70,baseScale:.82},
      breathScale:1.012,
      calm:{breathDuration:4000,swayDuration:5200,swayLeft:-.5,swayRight:.6},
      leaves:[
        {x:"-14%",y:"18%",cycle:9200,phase:-3000,drift:"1.4cqw",fall:"2.9cqw"},
        {x:"8%",y:"26%",cycle:12700,phase:-8500,drift:"1.1cqw",fall:"2.4cqw"}
      ],
      lines:[
        "河边树色正好，待茶上来写几句……",
        "汴河风光正好，看了就移不开眼。",
        "这一卷字句好，待我再读读。"
      ]
    },
    waiter: {
      placement:{x:55,y:84,baseScale:1.05},
      breathScale:1.018,
      calm:{breathDuration:2500,swayDuration:5500,swayLeft:0,swayRight:0},
      steam:{enabled:true,count:3,duration:4600,opacity:.48},
      greeting:{
        duration:460,cooldown:3200,stopOnPause:true,glow:false,
        poses:[{at:0,y:0,scale:1,lean:0},{at:.48,y:1.4,scale:.978,lean:1.6},{at:1,y:0,scale:1,lean:0}]
      },
      dots:{cycle:1580,stagger:145,lift:1.7},
      waiting:[
        "{{playerName}}，打听收餐人？快过来坐下说！",
        "热茶才端上来，快到这儿歇脚问问！",
        "里边请，有事问小满就成！"
      ],
      complete:[
        "茶还热着呢，慢慢喝不着急。",
        "路上走稳些，当心茶水打湿衣裳。"
      ]
    },
    chen: {
      placement:{x:73,y:74,baseScale:.92},
      breathScale:1.016,
      calm:{breathDuration:3200,swayDuration:4500,swayLeft:-.4,swayRight:.4},
      idleGesture:{
        interval:[5000,7000], duration:430,
        poses:[
          {at:0,y:0,scale:1}, {at:.3,y:1,scale:.986},
          {at:.59,y:-2.3,scale:1.016}, {at:1,y:0,scale:1}
        ]
      },
      sparkle:{cycle:8100,phase:-3000,opacity:.68},
      lines:[
        "船家还没来结清，再添盏好茶吧。",
        "汴京买卖多，做成这单就能歇上几日啦。",
        "坐在茶棚边吃茶边谈买卖，正好。"
      ]
    }
  },
  DOCK_SOUND_X: "16.1%",
  DOCK_SOUND_Y: "49.2%",
  DOCK_WHISPER_X: "20%",
  DOCK_WHISPER_Y: "33%",
  DOCK_WATERLINE_X: ["7%","23%"],
  DOCK_WATERLINE_Y: "55.5%",
  dock: {
    listeningPoint:{x:15,y:39},
    labelLift:2.4,
    framesPerSecond:30,
    sound:{
      count:2,firstDelay:1.3,interval:[2.8,3.8],nearInterval:[1.8,2.5],
      nearFirstDelay:.48,opacity:.42,nearOpacity:.51,life:1.38,stagger:.25,
      radius:[4,28],stroke:1,color:"#faebc8"
    },
    whisper:{
      interval:[7,11],life:2.8,opacity:.68,driftX:.8,riseY:2,fontSize:9.4,
      lines:[
        "……把船上的索拉紧些，日头上来水就急了……",
        "……这箱外地来的货，扛上车可得轻些……",
        "……对岸茶棚的生意可好啦……",
        "……听说东边码头又添了新船……"
      ]
    },
    water:{
      // Coordinates in the original image. The cutouts follow the painted dock, hull and gangway.
      bounds:{x:0,y:42,width:37,height:14.9},
      exclusions:[],
      cutouts:[
        [[.1,45.6],[2.2,46.2],[5.3,48.5],[8.4,49],[8.4,44.6],[11,42.5],
          [15.8,44],[19.1,45.9],[22.4,47.1],[23.2,51.5],[25,51.9],[26.1,55.3],
          [22.6,55.4],[17.3,55.5],[11,55],[8,53.7],[4.3,53.4],[.1,51.9]],
        [[36.9,42.1],[31.9,48.3],[31.9,54.4],[30.2,56.85],[36.9,56.85]]
      ],
      wake:{count:5,cycle:[3.5,5.8],opacity:.3,length:[10,22],driftX:1.05,driftY:1.28,arc:1.6},
      glint:{count:7,cycle:[3.8,7.4],opacity:[.16,.3],length:[6,15],driftX:.52},
      color:"#f9edcf",
      stroke:.75
    }
  }
};

(() => {
  const config = TEASHED_SCENE_CONFIG;
  const random = ([min,max]) => min + Math.random() * (max - min);
  const choose = entries => entries[Math.floor(Math.random() * entries.length)];
  const openedThisGame = new WeakSet();
  let activeSchedule;

  function decoration(parent, className, x, y) {
    const el = document.createElement("i");
    el.className = className;
    el.setAttribute("aria-hidden","true");
    if (x !== undefined) el.style.left = x;
    if (y !== undefined) el.style.top = y;
    parent.append(el);
    return el;
  }

  function decorateWaiter({el,visual,label}) {
    el.style.setProperty("--teashed-dot-lift",-config.actors.waiter.dots.lift + "px");
    el.style.setProperty("--teashed-dot-cycle",config.actors.waiter.dots.cycle + "ms");
    const dots = decoration(label.parentElement,"teashed-waiting-dots");
    for (let index = 0; index < 3; index++) {
      decoration(dots,"teashed-dot").style.animationDelay = index * config.actors.waiter.dots.stagger + "ms";
    }
    if (config.TEASHED_DEBUG_MODE) {
      decoration(visual,"teashed-crosshair teashed-steam-anchor",config.XIAOMAN_STEAM_X,config.XIAOMAN_STEAM_Y);
    }
  }

  function decorateXu({visual}) {
    for (const leaf of config.actors.xu.leaves) {
      const el = decoration(visual,"teashed-willow-leaf",leaf.x,leaf.y);
      el.style.animationDuration = leaf.cycle + "ms";
      el.style.animationDelay = leaf.phase + "ms";
      el.style.setProperty("--teashed-leaf-drift",leaf.drift);
      el.style.setProperty("--teashed-leaf-fall",leaf.fall);
    }
  }

  function decorateChen({visual}) {
    const {cycle,phase,opacity} = config.actors.chen.sparkle;
    const sparkle = decoration(visual,"teashed-bag-sparkle",config.CHEN_SPARKLE_X,config.CHEN_SPARKLE_Y);
    sparkle.style.animationDuration = cycle + "ms";
    sparkle.style.animationDelay = phase + "ms";
    sparkle.style.setProperty("--teashed-glint-opacity",opacity);
    if (config.TEASHED_DEBUG_MODE) {
      decoration(visual,"teashed-crosshair teashed-sparkle-anchor",config.CHEN_SPARKLE_X,config.CHEN_SPARKLE_Y);
    }
  }

  const decorations = {waiter:decorateWaiter,xu:decorateXu,chen:decorateChen};
  for (const [id,settings] of Object.entries(config.actors)) {
    NPC_BEHAVIOR_CONFIG[id] = {
      allowRandomFlip:false,
      followPlayerFacing:false,
      breathScale:settings.breathScale,
      calm:settings.calm,
      idleGesture:settings.idleGesture,
      greeting:settings.greeting,
      steam:settings.steam && {...settings.steam,steamOffsetX:config.XIAOMAN_STEAM_X,steamOffsetY:config.XIAOMAN_STEAM_Y},
      decorate:decorations[id],
      hawking:{managed:true}
    };
  }

  Game.attachTeashedNpc = actor => {
    actor.el.classList.add("teashed-npc");
    actor.el.style.setProperty("--teashed-bark-fade",config.barks.fade + "ms");
    if (config.TEASHED_DEBUG_MODE) decoration(actor.el,"teashed-crosshair teashed-foot-anchor");
    const behavior = Game.attachNpcBehavior(actor);
    activeSchedule?.actors.set(actor.sprite,behavior);
    return behavior;
  };

  Game.attachTeashedListening = ({el}) => {
    el.classList.add("teashed-listening");
    el.style.setProperty("--teashed-label-lift",-config.dock.labelLift + "px");
    return {
      update(_time,_x,_y,_blocked,nearby) {
        el.toggleAttribute("data-teashed-near",nearby === true);
      }
    };
  };

  Game.mountTeashedAmbient = (world,background) => {
    const schedule = {
      actors:new Map(), blocked:false, current:null, clock:0, showUntil:0, fadeUntil:0,
      previousTime:performance.now(), lastLine:new Map(),
      guidePending:!Game.state.mark && !openedThisGame.has(Game.state)
    };
    schedule.nextAt = schedule.guidePending ? config.barks.openingDelay : random(config.barks.rest);
    activeSchedule = schedule;
    const dock = Game.mountBoatAmbient(world,background,{
      ...config.dock,
      get debug() { return config.TEASHED_DEBUG_MODE; },
      overlayClass:"teashed-dock",
      clipId:"teashed-dock-water-clip",
      nearSelector:".teashed-listening[data-teashed-near]",
      soundOrigin:[config.DOCK_SOUND_X,config.DOCK_SOUND_Y],
      whisperOrigin:[config.DOCK_WHISPER_X,config.DOCK_WHISPER_Y],
      waterline:{x:config.DOCK_WATERLINE_X,y:config.DOCK_WATERLINE_Y},
      isReading:() => schedule.blocked,
      canStartWhisper:() => !schedule.current && schedule.clock >= schedule.fadeUntil
    });
    schedule.dock = dock;
    let minimapGuard;
    if (config.TEASHED_DEBUG_MODE) {
      minimapGuard = decoration(world,"teashed-minimap-guard",config.minimapSafeX + "%");
    }
    return () => {
      dock.dispose();
      minimapGuard?.remove();
      activeSchedule = undefined;
    };
  };

  Game.updateTeashedAmbient = (time,blocked) => {
    const schedule = activeSchedule;
    if (!schedule) return;
    const elapsed = Math.max(0,Math.min(200,time - schedule.previousTime));
    schedule.previousTime = time;
    schedule.blocked = blocked;
    if (!blocked) schedule.clock += elapsed;

    if (schedule.current && (blocked || schedule.clock >= schedule.showUntil)) {
      schedule.current.hideAmbient();
      schedule.current = null;
      schedule.fadeUntil = schedule.clock + config.barks.fade;
      schedule.nextAt = schedule.fadeUntil + random(config.barks.rest);
    }
    if (blocked || schedule.clock < schedule.nextAt || schedule.current || schedule.dock.whispering()) return;

    const incomplete = !Game.state.mark;
    const opening = schedule.guidePending && incomplete;
    const id = opening || (incomplete && Math.random() < config.barks.waiterWeight) ? "waiter" :
      choose([...schedule.actors.keys()].filter(id => !incomplete || id !== "waiter"));
    const settings = config.actors[id];
    const lines = id === "waiter" ? (incomplete ? settings.waiting : settings.complete) : settings.lines;
    const alternatives = lines.filter(text => text !== schedule.lastLine.get(lines));
    const line = opening ? lines[0] : choose(alternatives.length ? alternatives : lines);
    if (!line) return;
    const behavior = schedule.actors.get(id);
    if (!behavior.showAmbient(line)) return;
    if (opening) openedThisGame.add(Game.state);
    schedule.guidePending = false;
    schedule.lastLine.set(lines,line);
    schedule.current = behavior;
    schedule.showUntil = schedule.clock + config.barks.duration;
  };
})();
