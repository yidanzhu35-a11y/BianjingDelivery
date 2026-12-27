// npm install sharp (or set SPRITE_SHARP_MODULE to an existing sharp package path).
// node scripts/defringe_sprites.mjs
// node scripts/defringe_sprites.mjs --restore
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import {repairHairSpots} from "./sprite_halo_spots.mjs";

const ALPHA_CUTOFF = 25;
const EDGE_BAND_PX = 2;
const HALO_LUMA_THRESHOLD = 175;
const HALO_SAT_THRESHOLD = 42;
const HEAD_EXTRA_PASS = true;
const ENABLE_LOCAL_HAIR_REPAIR = true;

const TARGETS = [
  {name:"front.webp",frames:1},
  {name:"side.webp",frames:1},
  {name:"back.webp",frames:1},
  {name:"player-walk.png",frames:8},
  {name:"zhou.webp",frames:1},
  {name:"waiter.webp",frames:1}
];

const require = createRequire(import.meta.url);
const sharp = require(process.env.SPRITE_SHARP_MODULE || "sharp");
const project = fileURLToPath(new URL("../",import.meta.url));
const cast = path.join(project,"assets","cast");
const backup = path.resolve(project,"..","_sprite_backup_orig");

function luminance(r,g,b) {
  return .2126*r + .7152*g + .0722*b;
}

function isHalo(r,g,b) {
  return luminance(r,g,b) > HALO_LUMA_THRESHOLD &&
    Math.max(r,g,b) - Math.min(r,g,b) < HALO_SAT_THRESHOLD;
}

const inHead = (y,height) => HEAD_EXTRA_PASS && y < height * .30;
const edgeRadius = (y,height) => inHead(y,height) ? Math.max(3,EDGE_BAND_PX) : EDGE_BAND_PX;

// Integer squared Euclidean distance to original transparent pixels. Each frame
// has its own boundary, so color never bleeds between walking frames.
function edgeDistances(data,width,height) {
  const limit = Math.max(EDGE_BAND_PX,HEAD_EXTRA_PASS ? 3 : 0);
  const offsets = [];
  for (let dy=-limit;dy<=limit;dy++) {
    for (let dx=-limit;dx<=limit;dx++) {
      const distance = dx*dx + dy*dy;
      if (distance > 0 && distance <= limit*limit) offsets.push({dx,dy,distance});
    }
  }
  offsets.sort((a,b) => a.distance - b.distance);
  const distances = new Uint8Array(width*height).fill(255);
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      const pixel = y*width+x;
      if (!data[pixel*4+3]) {
        distances[pixel] = 0;
        continue;
      }
      for (const {dx,dy,distance} of offsets) {
        const nx=x+dx, ny=y+dy;
        if (nx<0 || nx>=width || ny<0 || ny>=height || !data[(ny*width+nx)*4+3]) {
          distances[pixel] = distance;
          break;
        }
      }
    }
  }
  return distances;
}

function localInterior(data,distances,width,height,x,y) {
  const targetDepth = distances[y*width+x];
  const neighbors = [];
  for (let dy=-2;dy<=2;dy++) {
    for (let dx=-2;dx<=2;dx++) {
      const nx=x+dx, ny=y+dy;
      if ((!dx&&!dy) || nx<0 || nx>=width || ny<0 || ny>=height) continue;
      const p=ny*width+nx, i=p*4;
      if (data[i+3]<245) continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      const distance=dx*dx+dy*dy;
      const depth=distances[p];
      const weight=(depth>targetDepth?1.65:1)/(distance+.4);
      neighbors.push({r,g,b,luma:luminance(r,g,b),halo:isHalo(r,g,b),weight,depth});
    }
  }
  if (!neighbors.length) return null;
  const deeper=neighbors.filter(p=>p.depth>targetDepth);
  const candidates=deeper.length ? deeper : neighbors;
  const weightSum=candidates.reduce((sum,p)=>sum+p.weight,0);
  const dark=candidates.filter(p=>p.luma<146 && !p.halo);
  const darkWeight=dark.reduce((sum,p)=>sum+p.weight,0);
  const brightWeight=candidates.reduce((sum,p)=>sum+(p.luma>176?p.weight:0),0);
  // Light aprons, skin, towels and porcelain remain light if their local
  // opaque interior is also light. Choose dark ink only if it dominates.
  const darkDominates=darkWeight>=weightSum*.56 && brightWeight<weightSum*.30;
  const reliable=candidates.filter(p=>!p.halo);
  const reliableWeight=reliable.reduce((sum,p)=>sum+p.weight,0);
  const donors=darkDominates ? dark : reliableWeight>=weightSum*.65 ? reliable : candidates;
  const weight=donors.reduce((sum,p)=>sum+p.weight,0);
  const rgb=["r","g","b"].map(channel=>donors.reduce((sum,p)=>sum+p[channel]*p.weight,0)/weight);
  return {rgb,luma:luminance(...rgb),darkDominates};
}

function cleanFrame(original,width,height) {
  const output=Buffer.from(original);
  const depth=edgeDistances(original,width,height);
  const anchored=new Uint8Array(width*height);
  const stats={noiseRemoved:0,rgbCleaned:0,opaqueHaloTightened:0,alphaTightened:0,edgePixelsChanged:0};
  const color=(i,source,strength) => {
    for(let c=0;c<3;c++) output[i+c]=Math.round(original[i+c]+(source[c]-original[i+c])*strength);
  };

  for (let y=0;y<height;y++) {
    const head=inHead(y,height);
    const radius=edgeRadius(y,height);
    for (let x=0;x<width;x++) {
      const pixel=y*width+x, i=pixel*4, a=original[i+3], distance=depth[pixel];
      if (!a || distance>radius*radius) continue;
      if (a<ALPHA_CUTOFF) {
        output[i+3]=0;
        stats.noiseRemoved++;
        continue;
      }
      const r=original[i],g=original[i+1],b=original[i+2];
      const bright=isHalo(r,g,b);
      const luma=luminance(r,g,b);
      if (a>=245 && (!bright || distance>4)) continue;
      const inner=localInterior(original,depth,width,height,x,y);
      if (!inner) continue;
      const lift=luma-inner.luma;
      const polluted=bright && inner.darkDominates && lift>33;

      if (a>=245) {
        if (!polluted) continue;
        color(i,inner.rgb,1);
        // Thin, nearly solid white rims may project beyond the true silhouette.
        if (distance<=2) output[i+3]=Math.round(a*(head ? .45 : .58));
        else output[i+3]=Math.round(a*(head ? .78 : .88));
        anchored[pixel]=1;
        stats.opaqueHaloTightened++;
      } else {
        // Strong matte contamination receives the actual local interior color.
        // Blend otherwise to retain natural watercolor variation and highlights.
        const strength=polluted || lift>36 ? 1 : lift>12 ? .82 : .42;
        // Don't darken a genuine light material if the nearest opaque
        // neighborhood is not predominantly dark and the colors disagree.
        if (!(bright && lift>28 && !inner.darkDominates)) {
          color(i,inner.rgb,strength);
          anchored[pixel]=1;
        }
        if (distance<=2) {
          const tighten=polluted && head ? .85 : .94;
          output[i+3]=Math.round(a*(tighten+(1-tighten)*a/255));
        }
      }
    }
  }

  // Fine strands can be translucent across their entire width. Propagate a
  // color already anchored to opaque interior at most one extra local step.
  const cleaned=Buffer.from(output);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const pixel=y*width+x,i=pixel*4,a=original[i+3],distance=depth[pixel];
    const radius=edgeRadius(y,height);
    if (anchored[pixel] || a<ALPHA_CUTOFF || a>=245 || distance>radius*radius) continue;
    const [r,g,b]=original.subarray(i,i+3);
    if (!isHalo(r,g,b)) continue;
    let donor=null;
    let best=Infinity;
    for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) {
      const nx=x+dx,ny=y+dy,d=dx*dx+dy*dy;
      if(!d||d>=best||nx<0||nx>=width||ny<0||ny>=height)continue;
      const p=ny*width+nx,j=p*4;
      if(!anchored[p]||original[j+3]<a||depth[p]<distance)continue;
      const rgb=[...cleaned.subarray(j,j+3)];
      if(luminance(...rgb)>150||luminance(r,g,b)-luminance(...rgb)<35)continue;
      donor=rgb;best=d;
    }
    if(donor){
      color(i,donor,1);
      if(distance<=2)output[i+3]=Math.round(a*(inHead(y,height) ? .88 : .94));
    }
  }

  for(let i=0;i<original.length;i+=4){
    const pixel=i/4,y=Math.floor(pixel/width);
    const rgbChanged=original[i]!==output[i]||original[i+1]!==output[i+1]||original[i+2]!==output[i+2];
    const alphaChanged=original[i+3]!==output[i+3];
    if(!rgbChanged&&!alphaChanged)continue;
    if(!original[i+3]||depth[pixel]>edgeRadius(y,height)**2){
      throw new Error("Unexpected change outside original transparent edge band.");
    }
    if(output[i+3]>original[i+3])throw new Error("Alpha increased unexpectedly.");
    stats.edgePixelsChanged++;
    if(rgbChanged)stats.rgbCleaned++;
    if(alphaChanged&&output[i+3]>0)stats.alphaTightened++;
  }
  return {data:output,stats};
}

async function decode(input) {
  return sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
}

async function processAsset(target) {
  const original=await fs.readFile(path.join(backup,target.name));
  const {data,info}=await decode(original);
  const {width,height,channels}=info;
  if(channels!==4 || width%target.frames)throw new Error("Unexpected RGBA or sheet dimensions: "+target.name);
  const output=Buffer.from(data);
  const frameWidth=width/target.frames;
  const stats=[];
  for(let frame=0;frame<target.frames;frame++){
    const pixels=Buffer.alloc(frameWidth*height*4);
    for(let y=0;y<height;y++){
      const start=(y*width+frame*frameWidth)*4;
      data.copy(pixels,y*frameWidth*4,start,start+frameWidth*4);
    }
    const result=cleanFrame(pixels,frameWidth,height);
    if(ENABLE_LOCAL_HAIR_REPAIR){
      result.stats.localHairRepairs=repairHairSpots(target.name,result.data,frameWidth,height);
    }
    for(let y=0;y<height;y++){
      const start=(y*width+frame*frameWidth)*4;
      result.data.copy(output,start,y*frameWidth*4,(y+1)*frameWidth*4);
    }
    stats.push(result.stats);
  }
  const image=sharp(output,{raw:{width,height,channels:4}});
  const encoded=await (target.name.endsWith(".png") ?
    image.png({compressionLevel:9}) : image.webp({lossless:true,effort:6,alphaQuality:100})).toBuffer();
  const decoded=await decode(encoded);
  if(decoded.info.width!==width||decoded.info.height!==height){
    throw new Error("Image dimensions changed: "+target.name);
  }
  // Some encoders normalize RGB hidden under fully transparent pixels; every
  // visible decoded pixel and the entire alpha mask must round-trip exactly.
  for(let i=0;i<output.length;i+=4){
    if(decoded.data[i+3]!==output[i+3] || (output[i+3] &&
      (decoded.data[i]!==output[i]||decoded.data[i+1]!==output[i+1]||decoded.data[i+2]!==output[i+2]))){
      throw new Error("Lossless encoding did not preserve visible RGBA: "+target.name);
    }
  }
  return {name:target.name,encoded,width,height,frameWidth,stats};
}

async function replaceAsset(name,content){
  const file=path.join(cast,name);
  const temp=file+".defringe.tmp";
  await fs.writeFile(temp,content);
  try { await fs.rename(temp,file); }
  finally { await fs.rm(temp,{force:true}); }
}

async function ensureBackups(){
  await fs.mkdir(backup,{recursive:true});
  for(const {name} of TARGETS){
    try {
      await fs.copyFile(path.join(cast,name),path.join(backup,name),fs.constants.COPYFILE_EXCL);
    } catch(error){
      if(error.code!=="EEXIST")throw error;
    }
  }
}

async function main(){
  const option=process.argv[2];
  if(option==="--restore"){
    const originals=await Promise.all(TARGETS.map(async ({name})=>({name,data:await fs.readFile(path.join(backup,name))})));
    for(const {name,data} of originals)await replaceAsset(name,data);
    console.log("Restored all target assets from "+backup);
    return;
  }
  if(option)throw new Error("Unknown option: "+option);
  if(!Number.isInteger(EDGE_BAND_PX)||EDGE_BAND_PX<1||EDGE_BAND_PX>3)throw new Error("EDGE_BAND_PX must be 1, 2, or 3.");
  await ensureBackups();
  // Validate all five standalone sprites and every sheet frame before writing.
  const results=[];
  for(const target of TARGETS)results.push(await processAsset(target));
  for(const {name,encoded,width,height,frameWidth,stats} of results){
    await replaceAsset(name,encoded);
    const totals={};
    for(const frame of stats)for(const [key,value] of Object.entries(frame))totals[key]=(totals[key]??0)+value;
    console.log(JSON.stringify({name,width,height,frameWidth,frames:stats.length,...totals}));
  }
  console.log("Original backups: "+backup);
}

main().catch(error=>{console.error(error);process.exitCode=1});
