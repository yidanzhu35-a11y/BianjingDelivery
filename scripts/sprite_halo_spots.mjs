// Local repairs for baked-in white matte spots that are wider than the normal
// edge band. Coordinates are native pixels within a single sprite/frame.
// The polygons follow hair, stray locks, and the waiter's gray headcloth only.
const HAIR_SPOTS = {
  "front.webp": [
    {points:[[64,62],[74,59],[76,71],[65,74]]},
    {points:[[57,99],[65,98],[70,106],[71,117],[77,125],[77,133],[69,134],[59,123]]},
    {points:[[174,91],[183,91],[184,112],[177,116],[174,110]]},
    {points:[[169,113],[176,113],[178,124],[174,133],[165,135],[163,130],[169,125]]},
    {points:[[151,135],[159,133],[158,146],[151,147],[149,142]]},
  ],
  "side.webp": [
    {points:[[111,16],[121,16],[121,26],[111,27]]},
    {points:[[99,49],[108,48],[111,61],[102,64]]},
    {points:[[249,51],[270,57],[272,72],[269,84],[260,92],[256,88],[260,72]]},
    {points:[[126,98],[135,97],[135,116],[127,117]]},
    {points:[[157,140],[172,143],[183,148],[182,158],[177,161],[172,166],[161,163],[158,155]]},
  ],
  "back.webp": [
    {points:[[92,62],[113,58],[112,72],[108,86],[100,101],[90,100]]},
    {points:[[220,75],[237,81],[239,107],[238,126],[229,137],[219,137],[224,119],[228,106]]},
    {points:[[212,137],[229,130],[226,153],[213,161],[210,154]]},
    {points:[[106,143],[116,142],[119,159],[110,161]]},
    {points:[[131,160],[141,162],[143,180],[131,180]]},
    {points:[[192,162],[201,163],[201,178],[192,178]]},
  ],
  "zhou.webp": [
    {points:[[204,49],[218,51],[224,67],[216,75],[210,70]]},
    {points:[[217,76],[232,78],[232,102],[226,113],[215,111],[218,99]]},
    {points:[[213,119],[223,117],[221,135],[216,140],[211,134]]},
    {points:[[106,135],[114,135],[118,150],[107,153]]},
  ],
  "waiter.webp": [
    {points:[[126,83],[140,83],[144,92],[136,104],[125,104],[124,96]],cloth:true},
    {points:[[235,73],[251,76],[253,98],[242,102],[235,93]]},
    {points:[[151,108],[159,109],[162,117],[153,118]]},
    {points:[[151,121],[166,121],[171,129],[171,141],[160,143],[153,136]]},
    {points:[[216,119],[224,119],[225,143],[217,145]]},
  ],
  "player-walk.png": [
    {points:[[165,77],[173,77],[177,81],[177,87],[173,89],[165,87]]},
  ],
};

const luminance = (r,g,b) => .2126*r + .7152*g + .0722*b;
const smoothstep = (start,end,value) => {
  const t = Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
};

function inPolygon(x,y,points) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i], [bx,by]=points[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
}

function localColor(data,width,height,x,y,cloth) {
  const radius=9;
  const sum=[0,0,0];
  let weight=0;
  for(let dy=-radius;dy<=radius;dy++) for(let dx=-radius;dx<=radius;dx++) {
    const nx=x+dx,ny=y+dy,distance=dx*dx+dy*dy;
    if(!distance||distance>radius*radius||nx<0||ny<0||nx>=width||ny>=height) continue;
    const i=(ny*width+nx)*4;
    const [r,g,b,a]=data.subarray(i,i+4);
    const light=luminance(r,g,b), chroma=Math.max(r,g,b)-Math.min(r,g,b);
    if(a<120||chroma>55||light>(cloth?158:130)||light<(cloth?83:32))continue;
    const w=(a/255)/(distance+1);
    sum[0]+=r*w;sum[1]+=g*w;sum[2]+=b*w;weight+=w;
  }
  return weight?sum.map(channel=>channel/weight):null;
}

export function repairHairSpots(name,data,width,height) {
  const original=Buffer.from(data);
  let repaired=0;
  for(const region of HAIR_SPOTS[name]??[]) {
    const xs=region.points.map(p=>p[0]),ys=region.points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++) {
      for(let x=Math.min(...xs);x<=Math.max(...xs);x++) {
        if(x<0||y<0||x>=width||y>=height||!inPolygon(x+.5,y+.5,region.points))continue;
        const i=(y*width+x)*4;
        const [r,g,b,a]=original.subarray(i,i+4);
        if(!a)continue;
        const light=luminance(r,g,b),chroma=Math.max(r,g,b)-Math.min(r,g,b);
        const strength=smoothstep(region.cloth?157:132,region.cloth?199:185,light)*
          (1-smoothstep(35,54,chroma));
        if(strength<.015)continue;
        const donor=localColor(original,width,height,x,y,region.cloth);
        if(!donor)continue;
        for(let c=0;c<3;c++)data[i+c]=Math.round(original[i+c]+(donor[c]-original[i+c])*strength);
        // Near-white matte trapped between loose strands is mostly background.
        // Remap coverage gently while retaining anti-aliased dark strand pixels.
        if(!region.cloth) {
          const white=smoothstep(181,238,light)*(1-smoothstep(18,43,chroma));
          data[i+3]=Math.round(a*(1-.72*white));
        }
        if(data[i]!==r||data[i+1]!==g||data[i+2]!==b||data[i+3]!==a)repaired++;
      }
    }
  }
  return repaired;
}
