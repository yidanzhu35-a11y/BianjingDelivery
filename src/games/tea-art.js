(() => {
  // Coordinates are relative to the centre of the painted rim on tea-table.webp.
  const turn = 2*Math.PI;
  const cx = 708, cy = 510;
  const radii = [0,155,211,256,295,324,346,364];
  function arc(c,x,y,r,fill,stroke,w=1,start=0,end=turn) {
    c.beginPath();
    c.arc(x,y,r,start,end);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.lineWidth=w; c.strokeStyle=stroke; c.stroke(); }
  }
  function line(c,d,color,width) {
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke(new Path2D(d));
  }
  function sprite(size,draw) {
    const layer = document.createElement("canvas");
    layer.width = layer.height = size;
    const c = layer.getContext("2d");
    c.translate(size/2,size/2);
    c.lineCap="round";
    draw(c);
    return layer;
  }
  function gradient(g,...colors) {
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function bubble(c,x,y,r) {
    arc(c,x,y,r,"#64612f40","#fffde398",Math.max(1,r*.15));
    arc(c,x,y,r*.72,null,"#ffffeddf",Math.max(1,r*.19),3.5,4.65);
    arc(c,x,y,r*.85,null,"#57532b70",Math.max(1,r*.12),.4,1.72);
  }
  // Bake the fine particulate layers once per session. Never read back the
  // cross-origin file:// backdrop. Only the small surface and utensils move.
  function materials() {
    const powder = sprite(360,c=>{
      const g = gradient(c.createRadialGradient(-27,-32,5,0,0,137),"#d4cd6b","#a8ac41","#7b8126","#423e16");
      arc(c,0,0,123,g);
      for(let i=0;i<7800;i++) {
        const a=Math.random()*turn, r=Math.sqrt(Math.random())*139;
        arc(c,r*Math.cos(a),r*Math.sin(a),Math.random()*3.4,
          ["#e3de7690","#f6df7844","#53521b65","#727a29ad"][i%4]);
      }
    });
    const foam = sprite(760,c=>{
      const g = gradient(c.createRadialGradient(-75,-110,2,0,0,378),"#fffdea","#fbf8dd","#f1efd1","#e9e7be","#f9f3d2");
      arc(c,0,0,374,g);
      for(let i=0;i<22000;i++){
        const a=Math.random()*turn,r=Math.sqrt(Math.random())*372;
        const x=r*Math.cos(a), y=r*Math.sin(a);
        if(i<1500) bubble(c,x,y,.8+Math.random()**4*3.5);
        else arc(c,x,y,.5+Math.random()*2,i%3?"#fffffc80":"#8e804b32");
      }
      for(let i=0;i<680;i++) {
        const a=i/680*turn, r=367-Math.random()**3*26;
        bubble(c,r*Math.cos(a),r*Math.sin(a),Math.random()*5+1);
      }
    });
    const bubbles = sprite(760,c=>{
      for(let i=0;i<980;i++) {
        const a=Math.random()*turn, r=Math.sqrt(Math.random())*348;
        const k=Math.cos(a*3+r*.029);
        bubble(c,r*Math.cos(a),r*Math.sin(a),1+Math.random()**2*(7+6*k));
      }
    });
    return {powder,foam,bubbles};
  }

  function whisk(c,x,y,tilt) {
    c.save();
    c.translate(x,y);
    c.rotate(1.12+tilt);
    c.shadowColor="#37200770"; c.shadowBlur=18; c.shadowOffsetY=15;
    const wood = gradient(c.createLinearGradient(-37,0,37,0),"#885222","#e6ac59","#ffde8a","#e6af5b","#9d612a");
    const handle = new Path2D("M-24 -159 Q-41 -280 -36 -435 Q0 -451 36 -435 Q41 -290 24 -159Z");
    c.fillStyle=wood;c.fill(handle);
    c.shadowColor="transparent";
    c.strokeStyle="#653912"; c.lineWidth=3;c.stroke(handle);
    for(let i=-30;i<32;i+=5) line(c,`M${i} -430 L${i*.65} -166`,"#8c511839",1.6);
    for(const y of [-324,-316,-205]) line(c,`M-36 ${y} q36 -10 72 0`,"#95501fba",3);
    for(let i=-16;i<=16;i++) {
      const u=i/16, edge=-4-25*u*u;
      const d=`M${u*22} -185 C${u*29} -112 ${u*98} -96 ${u*74} ${edge}`;
      line(c,d,"#774314",5.7);
      line(c,d,i%3===0?"#d9a553":"#ffe299",3.4);
    }
    for(let i=0;i<7;i++) line(c,`M-25 ${-173+i*3}q25 -7 50 0`,i%2?"#754327":"#402818",4);
    line(c,"M-46 -116 Q0 -94 46 -116","#6b3d19",4);
    c.restore();
  }

  // A demonstration in tea paste. All paths are original, expressed in bowl space.
  function bridge(c) {
    c.save();
    c.lineCap=c.lineJoin="round";
    const ink="#445629", pale="#88904e";
    arc(c,90,-131,45,"#b5a44aa0");
    line(c,"M-288 30 Q-123 -112 -36 -16 T148 -35 Q198 -73 282 30 M-245 38 Q-140 -43 -65 2 M141 13 Q208 -35 255 25","#90956563",8);
    line(c,"M-250 80 Q0 -157 250 80 M-244 98 Q0 -126 244 98",ink,10);
    line(c,"M-258 53 Q0 -193 258 53 M-249 71 Q0 -171 249 71",ink,5);
    for(let x=-234;x<250;x+=26){
      const y=x*x*.00189-39;
      line(c,`M${x} ${y-41}v37 M${x} ${y+3}l24 ${15+x*.09} M${x} ${y+16}l24 ${-16+x*.09}`,ink,4.5);
    }
    line(c,"M-268 100h115m-89 17h58m-30 13h50m316 -28h116m-92 14h58m-118 17h80 M-146 173h157m-74 14h130m-17 -19h58",pale,5);
    const boat=new Path2D("M-118 114Q-50 129 84 111L53 144H-80Z M-60 107Q-50 50 14 94L28 107Z");
    c.fillStyle=ink;c.fill(boat);
    line(c,"M-115 152H69 M21 92L80 160 M-129 -148q21 -2 29 16q5 -22 30 -28 M-51 -177q15 -4 23 8q2 -15 21 -19",ink,6);
    c.restore();
  }

  Game.teaView = (canvas, redraw) => {
    canvas.width=1448;canvas.height=1086;
    const c=canvas.getContext("2d");
    const {powder,foam,bubbles}=materials();
    const [pot,spoon]=["ewer","scoop"].map(name=>{
      const img = new Image();
      img.onload=redraw;
      img.src=Game.image(name);
      return img;
    });
    function tool(image,x,y,size,angle=0) {
      if (!image.naturalWidth) return;
      c.save();
      c.translate(x,y);c.rotate(angle);
      c.shadowColor="#36220e70";c.shadowBlur=21;c.shadowOffsetY=18;
      c.drawImage(image,0,0,size,size);
      c.restore();
    }
    function surface(round,water,work,spin,poor) {
      const r=radii[round-1]+(radii[round]-radii[round-1])*water;
      const strength=(round-1+work)/6;
      if(r>2) {
        c.save();
        arc(c,0,0,r,gradient(c.createRadialGradient(-r*.26,-r*.3,4,0,0,r),"#bbbf63","#858d33","#60691f","#333b16"),"#cab969",3);
        c.clip();
        c.rotate(spin);
        const head = r*(poor ? .902 : 1);
        c.globalAlpha=Math.min(1,strength*1.06);
        c.drawImage(foam,-head,-head,head*2,head*2);
        c.globalAlpha=Math.sin(Math.min(1,strength)*Math.PI)*.83;
        c.drawImage(bubbles,-r,-r,r*2,r*2);
        c.globalAlpha=1;
        for(let i=0;i<12;i++){
          const a=i*turn/12;
          c.rotate(a);
          const s=r*(.27+i*.053);
          arc(c,0,0,s,null,i%2?"#ffffdd5b":"#ffffdf26",1+5*(1-strength),a,a+.84);
          c.rotate(-a);
        }
        c.restore();
        arc(c,0,0,r-1,null,"#fffcda99",4,3.51,4.55);
        arc(c,0,0,r-1,null,"#fffcdab0",2,.39,1.31);
      }
      if(round===1 && work<1) {
        c.globalAlpha=(1-work)*(1-.23*water);
        const size = 145*(1-.3*water-.5*work);
        c.drawImage(powder,-size,-size,size*2,size*2);
        c.globalAlpha=1;
      }
      return r;
    }
    function stream(water,time,r) {
      // Follow the edge of the growing tea surface, leaving the centre intact.
      const tilt = Math.min(1,water*12);
      const a = -.1-.47*tilt, x = 352-168*tilt, y = -340+68*tilt;
      const size = 350+50*tilt;
      if(water) {
        const angle=-.66+water*1.4;
        const toX=Math.max(92,r*.9)*Math.cos(angle),toY=Math.max(92,r*.9)*Math.sin(angle);
        const fromX=x+size*(.024*Math.cos(a)-.205*Math.sin(a));
        const fromY=y+size*(.024*Math.sin(a)+.205*Math.cos(a));
        const d=`M${fromX} ${fromY} Q${fromX-48} ${fromY+32} ${toX} ${toY}`;
        line(c,d,"#b7e3d994",18);line(c,d,"#fffbdfb9",5);
        for(let i=0;i<3;i++){
          const t=(time/670+i/3)%1;
          c.globalAlpha=1-t;
          arc(c,toX,toY,5+t*70,null,"#e8faff",4);
        }
        c.globalAlpha=1;
      }
      tool(pot,x,y,size,a);
    }
    function gauge(dose,range) {
      const start=-2.8, span=2.46;
      const mark=(from,to,color,w)=>arc(c,0,0,383,null,color,w,start+from*span,start+to*span);
      mark(0,1,"#30281ecc",25);
      mark(0,1,"#f6e7bc97",4);
      mark(range[0],range[1],"#fbc657",18);
      if (dose) mark(0,dose,"#def4ea",7);
      arc(c,383*Math.cos(start+dose*span),383*Math.sin(start+dose*span),15,"#fffce2","#6c4e2b",4);
    }
    function guide(mode,round) {
      c.save();
      c.shadowColor="#2e2310";c.shadowBlur=9;
      c.setLineDash([16,18]);
      const color="#fff9dbed";
      if(mode==="circle") {
        const r=round===1?103:round===3?148:202;
        arc(c,0,0,r,null,color,6,.43,turn-.18);
        c.setLineDash([]);
        line(c,`M${r-24} -43l23 26 18 -32`,color,7);
      } else {
        line(c,"M-156 0H156",color,7);
        c.setLineDash([]);
        line(c,"M-128 -24L-156 0L-128 24M128 -24L156 0L128 24",color,7);
      }
      c.restore();
    }
    function draw(state,active,time) {
      const {round,mode,progress,spots,finished,poor,ink,example}=state;
      c.clearRect(0,0,canvas.width,canvas.height);
      c.save();
      c.translate(cx,cy);
      c.lineCap=c.lineJoin="round";
      if (!round) {
        tool(spoon,-128,-388,490);
      } else {
        const pouring=mode==="pour" || mode==="auto";
        const fill=mode==="pour" ? Math.min(1,active.water/active.range[0]) : active.water;
        const r=surface(round,pouring?fill:1,finished?1:progress,active.spin,poor);
        if(finished) {
          c.save();
          arc(c,0,0,poor?r*.86:r-11); c.clip();
          if(example) bridge(c);
          for(const path of ink) {
            if (!path.length) continue;
            c.beginPath(); c.moveTo(...path[0]);
            for(const pt of path) c.lineTo(...pt);
            c.strokeStyle="#455722d9";c.lineWidth=9;c.stroke();
          }
          c.restore();
        } else if(pouring) {
          stream(active.water,time,r);
          if(mode==="pour") gauge(active.water,active.range);
        } else {
          if(mode==="spots") {
            for(const [x,y] of spots) {
              bubble(c,x,y,39);
              arc(c,x,y,48,null,"#734719c9",4);
            }
          } else if(progress<1) {
            c.globalAlpha=active.tip ? .42 : 1;
            guide(mode,round);
            c.globalAlpha=1;
          }
          if(active.trail.length>1) {
            c.save();
            arc(c,0,0,r);c.clip();
            active.trail.forEach(([x,y],i)=>{
              const k=i/active.trail.length;
              arc(c,x,y,8+14*k,"#fffde558");
              bubble(c,x+23*Math.cos(i*2),y+14*Math.sin(i),2+4*k);
            });
            c.restore();
          }
          const [x,y]=active.tip || [r*.75,-r*.62];
          whisk(c,x,y,.15*x/300);
        }
      }
      c.restore();
    }
    function point(event) {
      const rect=canvas.getBoundingClientRect();
      return [(event.clientX-rect.left)*canvas.width/rect.width-cx,(event.clientY-rect.top)*canvas.height/rect.height-cy];
    }
    return {draw,point};
  };
})();
