const HONGQIAO_AMBIENT_CONFIG = {
  HONGQIAO_DEBUG_MODE: false,
  BASKET_SPARKLE_X: "82%",
  BASKET_SPARKLE_Y: "23.5%",
  BOAT_SOUND_X: "62.5%",
  BOAT_SOUND_Y: "37.3%",
  BOAT_WHISPER_X: "63.2%",
  BOAT_WHISPER_Y: "33%",
  BOAT_WATERLINE_X: ["59%","71%"],
  BOAT_WATERLINE_Y: "43.25%",
  fu: {
    breathScale: 1.022,
    calm: {breathDuration:2400, swayDuration:3400, swayLeft:-0.7, swayRight:0.7},
    sparkle: {count:3, cycle:2800, opacity:0.72, spread:36, sizes:[27,35,24]},
    greeting: {
      duration:400, cooldown:3500, stopOnPause:true,
      poses: [
        {at:0,y:0,scale:1}, {at:.18,y:0,scale:.98}, {at:.46,y:-5.5,scale:1.02},
        {at:.82,y:0,scale:.985}, {at:1,y:0,scale:1}
      ]
    },
    dots: {lift:1.8, cycle:1550, stagger:145},
    bark: {
      interval: [6000,10000],
      duration: 3000,
      waiting: [
        "哎呀，这两筐果子还差不少呢！",
        "{{playerName}}，快搭把手，帮我装满这两筐果子吧！",
        "一早就在这儿收拾，就差你搭把手啦！"
      ],
      complete: [
        "新到的果子，水灵着呢！",
        "多亏{{playerName}}搭把手，这下可好做买卖了！",
        "快来瞧瞧，香香的果子，正当时呢！"
      ]
    }
  },
  listening: {labelLift:2.4},
  sound: {
    count:2, firstDelay:0.8, interval:[2.5,3.5], nearInterval:[1.6,2.2],
    nearFirstDelay:.45, opacity:.45, nearOpacity:.55, life:1.35, stagger:.26,
    radius:[5,33], stroke:.85, color:"#fbebc1"
  },
  whisper: {
    interval:[6,9], life:2.8, opacity:.72, driftX:.8, riseY:2.2, fontSize:9.6,
    lines:[
      "……前头水不深，撑慢些……",
      "……这些外地来的货，日头偏西就该靠码头了……",
      "……哎哟——稳住船头……",
      "……听说汴河那头的船又过不去啦……"
    ]
  },
  water: {
    // Original-image percentages. Exclusions trace the painted hull and two rail posts.
    bounds:{x:44.5,y:37.9,width:41.5,height:10.55},
    exclusions:[
      {x:58.75,y:37.9,width:12.0,height:5.3},
      {x:49.10,y:42.65,width:3.2,height:5.8},
      {x:78.55,y:42.65,width:3.4,height:5.8}
    ],
    wake:{count:5, cycle:[3.6,5.6], opacity:.32, length:[10,26], driftX:1.25, driftY:1.95, arc:2.15},
    glint:{count:8, cycle:[3.8,7.2], opacity:[.18,.35], length:[7,17], driftX:.65},
    color:"#faedcb",
    stroke:.75
  },
  framesPerSecond: 30
};

(() => {
  const config = HONGQIAO_AMBIENT_CONFIG;
  const {fu} = config;
  function decorateFu({el,visual,label}) {
    const basket = document.createElement("i");
    basket.className = "fu-basket-effects";
    basket.setAttribute("aria-hidden","true");
    basket.style.left = config.BASKET_SPARKLE_X;
    basket.style.top = config.BASKET_SPARKLE_Y;
    basket.style.setProperty("--fu-spark-cycle",fu.sparkle.cycle + "ms");
    basket.style.setProperty("--fu-spark-opacity",fu.sparkle.opacity);
    basket.classList.toggle("fu-basket-debug",config.HONGQIAO_DEBUG_MODE);
    for (let index = 0; index < fu.sparkle.count; index++) {
      const glint = document.createElement("i");
      glint.className = "fu-sparkle";
      glint.style.left = (index - (fu.sparkle.count - 1) / 2) * fu.sparkle.spread + "%";
      glint.style.setProperty("--fu-spark-size",fu.sparkle.sizes[index % fu.sparkle.sizes.length] + "%");
      glint.style.animationDelay = -index * fu.sparkle.cycle / fu.sparkle.count + "ms";
      basket.append(glint);
    }
    visual.append(basket);

    const dots = document.createElement("i");
    dots.className = "fu-waiting-dots";
    dots.setAttribute("aria-hidden","true");
    el.style.setProperty("--fu-dot-cycle",fu.dots.cycle + "ms");
    el.style.setProperty("--fu-dot-lift",-fu.dots.lift + "px");
    for (let index = 0; index < 3; index++) {
      const dot = document.createElement("i");
      dot.style.animationDelay = index * fu.dots.stagger + "ms";
      dots.append(dot);
    }
    label.after(dots);
  }

  NPC_BEHAVIOR_CONFIG.fu = {
    allowRandomFlip:false,
    followPlayerFacing:false,
    breathScale:fu.breathScale,
    calm:fu.calm,
    greeting:fu.greeting,
    decorate:decorateFu,
    hawking:{
      barkInterval:fu.bark.interval,
      duration:fu.bark.duration,
      lines:() => Game.scenes.bridge.ready() ? fu.bark.complete : fu.bark.waiting
    }
  };

  Game.attachHongqiaoListening = ({el}) => {
    el.classList.add("hongqiao-listening");
    el.style.setProperty("--hongqiao-label-lift",-config.listening.labelLift + "px");
    return {
      update(_time,_x,_y,_blocked,nearby) {
        el.toggleAttribute("data-hongqiao-near",nearby === true);
      }
    };
  };

  Game.mountHongqiaoAmbient = (world,background) => Game.mountBoatAmbient(world,background,{
    ...config,
    get debug() { return config.HONGQIAO_DEBUG_MODE; },
    soundOrigin:[config.BOAT_SOUND_X,config.BOAT_SOUND_Y],
    whisperOrigin:[config.BOAT_WHISPER_X,config.BOAT_WHISPER_Y],
    waterline:{x:config.BOAT_WATERLINE_X,y:config.BOAT_WATERLINE_Y},
    nearSelector:".hongqiao-listening[data-hongqiao-near]",
    clipId:"hongqiao-water-clip"
  }).dispose;
})();
