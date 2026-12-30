(() => {
  async function loadArt(src) {
    const image = new Image();
    if (location.protocol !== "file:") image.crossOrigin = "anonymous";
    image.src = src;
    await image.decode();
    // A file:// browser may display a local image but forbid exporting its pixels.
    if (location.protocol === "file:") {
      const probe = document.createElement("canvas").getContext("2d");
      probe.drawImage(image,0,0,1,1);
      probe.getImageData(0,0,1,1);
    }
    return image;
  }

  Game.drawTravelPoster = async report => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    const ink = "#463829", red = "#944331", gold = "#d7b980";
    const family = '"Bianjing Serif",SimSun,serif';
    const fontText = ["汴京食游记雨落汴京留念",report.name,report.poem,report.opening,report.rank,report.comment,...report.stamps].join("");
    await document.fonts.ready;
    await Promise.allSettled([document.fonts.load("28px " + family,fontText),document.fonts.load("bold 68px " + family,fontText)]);
    const images = await Promise.allSettled([report.portrait,...report.pictures.map(p => p.image)].map(loadArt));

    function type(size,color=ink,weight=400) {
      ctx.font = weight + " " + size + "px " + family;
      ctx.fillStyle = color;
    }
    function center(text,x,y,size,color,weight) {
      type(size,color,weight);
      ctx.textAlign = "center";
      ctx.fillText(text,x,y);
    }
    function rule(x,y,w,h=1,color="#aa936d") {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    }
    function frame(x,y,w,h,color,line=1) {
      ctx.lineWidth = line;
      ctx.strokeStyle = color;
      ctx.strokeRect(x,y,w,h);
    }
    function seal(word,x,y,size) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-.038);
      frame(0,0,size,size,red,3);
      frame(4,4,size-8,size-8,red);
      center(word.slice(0,2),size/2,size*.45,size*.32,red,700);
      center(word.slice(2),size/2,size*.81,size*.32,red,700);
      ctx.restore();
    }
    function art(index,x,y,w,h) {
      const image = images[index].value;
      if (!image) return;
      const scale = Math.min(w/image.width,h/image.height);
      const width = image.width*scale, height = image.height*scale;
      ctx.drawImage(image,x+(w-width)/2,y+(h-height)/2,width,height);
    }
    function paragraph(text,y) {
      type(26);
      ctx.textAlign = "left";
      let line = "";
      for (const ch of text) {
        if (line && ctx.measureText(line+ch).width > 740) {
          ctx.fillText(line,80,y);
          y += 40;
          line = "";
        }
        line += ch;
      }
      ctx.fillText(line,80,y);
      return y+40;
    }

    rule(0,0,900,1350,"#f4ecdc");
    // Fine pigment speckles, deterministic so a second copy keeps the same paper.
    let seed = 1183;
    function random() { seed = (seed*16807)%2147483647; return seed/2147483647; }
    ctx.fillStyle = "#80603914";
    for (let i=0;i<24000;i++) ctx.fillRect(random()*900,random()*1350,1+random(),1);
    frame(26,26,848,1298,"#5c4330",4);
    frame(36,36,828,1278,"#806447");
    for (const [x,y,dx,dy] of [[38,38,1,1],[862,38,-1,1],[38,1312,1,-1],[862,1312,-1,-1]]) {
      ctx.save();ctx.translate(x,y);ctx.scale(dx,dy);
      ctx.beginPath();ctx.moveTo(0,28);ctx.lineTo(19,28);ctx.lineTo(19,10);ctx.lineTo(9,10);ctx.lineTo(9,18);
      ctx.moveTo(0,0);ctx.lineTo(28,0);ctx.lineTo(28,19);ctx.lineTo(42,19);
      ctx.strokeStyle="#806447";ctx.lineWidth=2;ctx.stroke();ctx.restore();
    }
    center("汴京食游记",450,134,68,ink,700);
    center("《雨落汴京 · 清明上河图里送外卖》",450,187,26);
    frame(769,61,42,126,red,3);
    frame(773,65,34,118,red);
    [..."雨落汴京"].forEach((ch,i) => center(ch,790,93+i*27,23,red,700));
    rule(72,222,756);
    art(0,83,248,275,342);
    const [main,...extras] = report.pictures;
    const mainHeight = extras.length ? 178 : 271;
    frame(400,250,390,mainHeight+6,"#a78662");
    art(1,403,253,384,mainHeight);
    center(main.title,595,250+mainHeight+33,22);
    extras.forEach((p,i) => {
      const x = extras.length===1 ? 525 : 423+i*183;
      frame(x,478,140,82,"#b49c78");
      art(i+2,x+2,480,136,78);
      center(p.title,x+70,586,19);
    });
    rule(72,614,756);
    const y = paragraph(report.opening,671);
    paragraph(report.poem,y);
    rule(72,888,756);
    report.stats.forEach(([label,value],i) => {
      const x = 166+i*190;
      center(label,x,936,23);
      center(value,x,988,36,red,600);
      if (i) rule(x-95,913,1,83);
    });
    rule(233,1023,434,65,red);
    frame(240,1030,420,51,gold);
    center("称号 ·「"+report.rank+"」",450,1066,32,"#fff2d6",700);
    center(report.comment,450,1126,22);
    const seals = [...report.stamps,"汴京留念"];
    seals.forEach((s,i) => seal(s,450-(seals.length*87-16)/2+i*87,1150,70));
    center("九百年前汴河畔的热气与吆喝，至今仍活在我们的烟火人间里。",450,1264,21);
    center(report.name+" 游历于汴京",450,1300,20,red);
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG export failed")),"image/png"));
  };
})();
