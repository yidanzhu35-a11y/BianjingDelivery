// 食谱按浏览器标签页收集，与本局订单、五条见闻分别记账。
const SHOP_MENU_DISHES = [
  {
    id:"mutton_mantou", title:"羊肉小馒头", tag:"招牌热笼",
    tagline:"一口咬下去，竟然满嘴羊肉香？",
    story:"北宋汴京“贵羊贱猪”，羊肉馅最体面；当时“馒头”多指带馅面食，与包子常常混称。",
    source:"（宋）孟元老《东京梦华录》卷八《是月巷陌杂卖》：“……羊肉小馒头、龟儿沙馅之类。”",
    image:"assets/foods/mantou_whole.jpg", imageCredit:"游戏插画",
    unlockHint:"在食店试吃或查看今日宋食",
    unlockedFrom:["shop-signboard","shop-steamer"],
    brokenImage:"assets/foods/mantou_broken.jpg",
    card:{
      image:"assets/cards/gengyutu_baozi.png",
      alt:"《耕渔图卷》船尾偷吃包子局部",
      body:"在宋代，“馒头”往往指带馅的蒸制面食，与今天大家常说的包子名实相通；而没馅的白面蒸饼，因北宋时避宋仁宗赵祯（“祯”与“蒸”同音）名讳，民间多改称“炊饼”。南宋《燕翼诒谋录》便直注“包子，即馒头别名”，据载宋仁宗过生日时还曾专门“赐群臣包子”。汴京街市上的包子花样更是丰富：正店酒楼有招牌“王楼山洞梅花包子”，素菜发酵馅常唤作“酸馅”，州桥夜市甚至卖着“每个不过十五文”的鳝鱼包子。就连古画里的船尾，也抓拍到了船工趁人不备、从热气腾腾的圆笼里偷啃带褶包子的生趣一幕。",
      source:"（宋）孟元老《东京梦华录》卷八《是月巷陌杂卖》、卷二《御街》《州桥夜市》；（宋）王栐《燕翼诒谋录》",
      imageCredit:"台北故宫博物院藏 · 旧传唐李思训《耕渔图卷》（局部，学界多考为明代绘本；船尾食笼偷吃包子细节）"
    }
  },
  {
    id:"hubing", title:"胡饼", tag:"街市常食",
    tagline:"名字带“胡”字，却吃了上千年",
    story:"汉唐传入中原的烤制面饼，到了北宋依然是汴京大小食店常见的扎饱主食，趁热掰开麦香扑鼻。",
    source:"（宋）孟元老《东京梦华录》卷四《食店》：“大凡食店，大者谓之‘分茶’，则有头羹、石髓羹、白肉、胡饼……”",
    image:"assets/foods/hubing.webp", imageCredit:"",
    unlockHint:"查看食店招牌上的「胡饼」",
    unlockedFrom:["shop-signboard"]
  },
  {
    id:"jiangpodao", title:"姜泼刀", tag:"刀切面食",
    tagline:"名字像武侠招式，其实是一碗面",
    story:"北宋大食店里的特色刀切面食，讲究利落刀工与姜味辛香，湿冷的雨天来上一碗最驱寒。",
    source:"（宋）孟元老《东京梦华录》卷四《食店》：“……生软羊面、桐皮面、姜泼刀、回刀、冷淘……”",
    image:"assets/foods/jiangpodao.webp", imageCredit:"",
    unlockHint:"查看食店招牌上的「姜泼刀」",
    unlockedFrom:["shop-signboard"]
  },
  {
    id:"lengtao", title:"冷淘", tag:"消暑凉面",
    tagline:"没有空调的宋朝，早就有凉面啦",
    story:"将煮熟的面条过凉水降温，再拌以浇头配菜，是宋人暑天离不开的爽口面食。",
    source:"（宋）孟元老《东京梦华录》卷四《食店》：“……姜泼刀、回刀、冷淘、棋子、寄炉面饭之类。”",
    image:"assets/foods/lengtao.webp", imageCredit:"",
    unlockHint:"查看食店招牌上的「冷淘」",
    unlockedFrom:["shop-signboard"]
  },
  {
    id:"jiahetun", title:"假河鲀", tag:"酒楼巧菜",
    tagline:"嘴馋怕中毒？古人早会做“平替”",
    story:"河鲀味美却有剧毒，宋代厨师遂用安全鱼肉等食材仿制其形态与风味，可见汴京酒楼“假菜”厨艺之巧。",
    source:"（宋）孟元老《东京梦华录》卷二《饮食果子》：“……群仙羹、假河鲀、白泺齑货鳜鱼、假元鱼……”",
    image:"assets/foods/jiahetun.webp", imageCredit:"",
    unlockHint:"查看食店招牌上的「假河鲀」",
    unlockedFrom:["shop-signboard"]
  },
  {
    id:"xishouxie", title:"洗手蟹", tag:"下酒凉菜",
    tagline:"不是让你洗完手才吃，而是快到只需洗个手",
    story:"汴京酒楼里的快手生腌蟹：鲜蟹治净斩件，用酒、酱、姜等调料快速浸渍入味，片刻即成下酒好菜。",
    source:"（宋）孟元老《东京梦华录》卷二《饮食果子》：“……假元鱼……洗手蟹之类，逐时旋行索唤，不许一味有阙。”",
    image:"assets/foods/xishouxie.webp", imageCredit:"",
    unlockHint:"查看食店招牌上的「洗手蟹」",
    unlockedFrom:["shop-signboard"]
  }
];

(() => {
  const key = "game_foods_v1";
  const unlockedFoods = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved)) {
      for (const dish of SHOP_MENU_DISHES) {
        if (saved.includes(dish.id)) unlockedFoods.add(dish.id);
      }
    }
  } catch {
    // 禁用存储时，仍可在当前页面收集。
  }
  Game.unlockedFoods = unlockedFoods;
  Game.collectFood = id => {
    if (unlockedFoods.has(id)) return false;
    unlockedFoods.add(id);
    try {
      sessionStorage.setItem(key,JSON.stringify([...unlockedFoods]));
    } catch {
      // 保留内存中的收集结果。
    }
    return true;
  };
})();
