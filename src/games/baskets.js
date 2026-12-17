(() => {
  function paint(width, height, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"), width, height);
    return canvas;
  }

  function tabletop(ctx, w, h) {
    ctx.fillStyle = "#a56840";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const y = Math.random() * h;
      const x = Math.random() * w;
      ctx.strokeStyle = i % 2 ? "#56260911" : "#ffdb9812";
      ctx.lineWidth = Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(x - 480, y);
      ctx.bezierCurveTo(x - 80, y + 14, x, y - 16, x + 480, y);
      ctx.stroke();
    }
    for (let y = 100; y < h; y += 176) {
      ctx.fillStyle = "#45241399";
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = "#ffdf9b70";
      ctx.fillRect(0, y + 3, w, 2);
    }
  }

  // Crossing strips, with the shadow at alternating ends of each weave.
  function weave(ctx, w, h) {
    ctx.fillStyle = "#885225";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      for (let y = 0; y < h; y += 32) {
        const across = (x + y) % 64 === 0;
        const g = ctx.createLinearGradient(x,y,x + (across ? 32 : 0),y + (across ? 0 : 32));
        g.addColorStop(0, "#b47736");
        g.addColorStop(.44, Math.random() < .5 ? "#efc477" : "#e7b468");
        g.addColorStop(1, "#bc7930");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 31, 31);
        ctx.fillStyle = "#fff6c85c";
        ctx.fillRect(x + 2, y + 2, across ? 29 : 2, across ? 2 : 29);
      }
    }
  }

  function buildModels(T) {
    const resources = new Set();
    function keep(resource) {
      resources.add(resource);
      return resource;
    }
    function texture(canvas) {
      const map = keep(new T.CanvasTexture(canvas));
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      return map;
    }
    const wicker = texture(paint(256, 256, weave));
    const shade = texture(paint(128,128,ctx => {
      const g = ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,"#2f130bbd");
      g.addColorStop(.6,"#39160766");
      g.addColorStop(1,"#38130600");
      ctx.fillStyle = g;
      ctx.fillRect(0,0,128,128);
    }));
    const sphere = keep(new T.SphereGeometry(1,32,24));
    const plane = keep(new T.PlaneGeometry());
    const shadowMaterial = keep(new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
    function mesh(parent, geometry, material, x, y, z) {
      const object = new T.Mesh(keep(geometry), keep(material));
      object.position.set(x,y,z);
      parent.add(object);
      return object;
    }
    function shadow(parent,w,d,y) {
      const s = mesh(parent,plane,shadowMaterial,0,y,0);
      s.rotation.x = -Math.PI / 2;
      s.scale.set(w,d,1);
    }
    function finish(color) {
      return new T.MeshStandardMaterial({color,roughness:.76});
    }
    function oval(parent,color,x,y,z,rx,ry,rz) {
      const o = mesh(parent,sphere,finish(color),x,y,z);
      o.scale.set(rx,ry,rz);
      return o;
    }
    function tube(parent,points,radius,color,closed=false) {
      const path = new T.CatmullRomCurve3(points,closed);
      return mesh(parent,new T.TubeGeometry(path, Math.max(16,points.length * 2),radius,8,closed),finish(color),0,0,0);
    }
    function stem(parent,x,y,z,angle) {
      const twig = mesh(parent,new T.CylinderGeometry(.027,.04,.26),finish(0x653710),x,y,z);
      twig.rotation.z = angle;
      const leaf = oval(parent,0x598127,x+.13,y+.02,z+.06,.22,.045,.091);
      leaf.rotation.z = .35;
      leaf.rotation.x = .6;
    }
    function peach() {
      const group = new T.Group();
      const skin = sphere.clone();
      const pos = skin.attributes.position;
      const colors = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const seam = Math.exp(-90*x*x);
        pos.setXYZ(i, x*.46, y*.43 - Math.max(0,y)**9*.094*seam, z*.44*(1-.08*seam));
        const blush = new T.Color(0xffd286).lerp(new T.Color(0xf04052),.5+.45*y+.12*x);
        colors.push(blush.r,blush.g,blush.b);
      }
      skin.setAttribute("color",new T.Float32BufferAttribute(colors,3));
      skin.computeVertexNormals();
      mesh(group,skin,new T.MeshStandardMaterial({vertexColors:true}),0,.43,0);
      stem(group,0,.82,0,-.34);
      shadow(group,1.28,1.28,.014);
      return group;
    }
    function pear() {
      const group = new T.Group();
      const profile = [[0,-.86],[.23,-.82],[.37,-.69],[.45,-.5],[.46,-.31],[.42,-.1],
        [.31,.13],[.24,.32],[.21,.56],[.16,.69],[.07,.76],[0,.76]];
      const curve = new T.SplineCurve(profile.map(p => new T.Vector2(...p)));
      const body = mesh(group,new T.LatheGeometry(curve.getPoints(36),32),finish(0xf8bf29),0,.44,0);
      body.rotation.z = -Math.PI / 2 + .14;
      stem(group,.82,.56,0,-1.1);
      shadow(group,2.25,1.2,.016);
      return group;
    }
    function dates() {
      const group = new T.Group();
      const base = new T.BoxGeometry(1.79,.5,1.79,8,4,8);
      const pos = base.attributes.position;
      for (let i=0; i<pos.count; i++) {
        const point = new T.Vector3().fromBufferAttribute(pos,i);
        const core = point.clone().clamp(new T.Vector3(-.74,-.1,-.74),new T.Vector3(.74,.1,.74));
        const rounded = point.sub(core).setLength(.15).add(core);
        pos.setXYZ(i,rounded.x,rounded.y,rounded.z);
      }
      base.computeVertexNormals();
      mesh(group,base,finish(0xba7037),0,.26,0);
      for (let x=0; x<4; x++) {
        for (let z=0; z<3; z++) {
          const date = oval(group,(x+z)%2 ? 0x9c2718 : 0xb7381d,(x-1.5)*.42,.53,(z-1)*.56,.2,.22,.277);
          date.rotation.y = Math.sin(x*3+z)*.22;
        }
      }
      const twine = [[-.86,.04],[-.92,.56],[-.76,.73],[0,.76],[.76,.73],[.92,.56],[.86,.04],[0,.03]];
      for (const axis of [0,Math.PI/2]) {
        const band = tube(group,twine.map(([x,y]) => new T.Vector3(x,y,0)),.045,0xffd688,true);
        band.rotation.y = axis;
      }
      oval(group,0xeac082,0,.81,0,.105,.07,.105);
      shadow(group,2.7,2.7,.016);
      return group;
    }
    function basket({width,depth,layers}) {
      const group = new T.Group();
      const w = width/2+.09, d = depth/2+.09;
      const height = layers === 2 ? 1.78 : .49;
      shadow(group,width*1.75,depth*1.87,-.14);
      const mat = keep(wicker.clone());
      mat.repeat.set(width*.77,depth*.77);
      mesh(group,new T.BoxGeometry(w*2,.12,d*2),
        new T.MeshStandardMaterial({map:mat,color:0xccac7e}),0,-.06,0);
      // A low front lip exposes the first layer, even when the back is two layers high.
      const outline = new T.Path();
      const r = .19;
      outline.moveTo(-w+r,-d);
      outline.lineTo(w-r,-d);
      outline.quadraticCurveTo(w,-d,w,-d+r);
      outline.lineTo(w,d-r);
      outline.quadraticCurveTo(w,d,w-r,d);
      outline.lineTo(-w+r,d);
      outline.quadraticCurveTo(-w,d,-w,d-r);
      outline.lineTo(-w,-d+r);
      outline.quadraticCurveTo(-w,-d,-w+r,-d);
      const perimeter = outline.getLength();
      const path = outline.getSpacedPoints(Math.round(perimeter*12));
      const bottom = [], rim = [], vertices = [], uv = [], indices = [];
      path.forEach(({x,y:z},i) => {
        const top = height * (1 - .65 * T.MathUtils.smoothstep(z/d, .1, 1));
        bottom.push(new T.Vector3(x,0,z));
        rim.push(new T.Vector3(x*1.035,top,z*1.035));
        vertices.push(...bottom[i].toArray(),...rim[i].toArray());
        const u = i/(path.length-1)*Math.round(perimeter*.82);
        uv.push(u,0,u,top*.82);
        const j = i*2;
        if (i) indices.push(j-2,j-1,j, j,j-1,j+1);
      });
      const wall = new T.BufferGeometry();
      wall.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
      wall.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      wall.setIndex(indices);
      wall.computeVertexNormals();
      mesh(group,wall,new T.MeshStandardMaterial({map:wicker,side:T.DoubleSide}),0,0,0);
      bottom.pop();
      rim.pop();
      tube(group,bottom,.07,0x8f5122,true);
      if (layers === 2) {
        const divider = rim.map(v => new T.Vector3(v.x*.985, v.y*.51, v.z*.985));
        tube(group,divider,.056,0x683512,true);
        tube(group,divider.map(v => new T.Vector3(v.x,v.y+.07,v.z)),.035,0xffd98e,true);
      }
      const lip = tube(group,rim,.085,0xe6ab52,true);
      tube(group,rim.map(v => new T.Vector3(v.x,v.y-.116,v.z)),.038,0x895221,true);
      for (const side of [-1,1]) {
        const grip = [[-.49,0],[-.42,.28],[0,.38],[.42,.28],[.49,0]];
        tube(group,grip.map(([z,y]) => new T.Vector3(side*(w*1.035+y*.45),height+y,z)),.067,0xb97936);
      }
      return {group,lip};
    }
    return {basket, fruit:[peach(),pear(),dates()], dispose:() => resources.forEach(r => r.dispose())};
  }

  // The stage is 16 by 8 camera units. Keep the click targets attached to
  // the two moving baskets while the stock stays in reach at the bottom.
  const layouts = {
    overview: [[-3.9,1.06],[3.15,1.06]],
    deep: [[-2.45,1.14],[4.7,.79]],
    long: [[-5.2,.77],[2,1.26]]
  };
  const layoutFor = selected => selected === null ? layouts.overview : selected === 0 ? layouts.deep : layouts.long;
  function positionButton(button, x, scale, width) {
    button.style.left = (x+8)*6.25 + "%";
    button.style.width = (width+1.15)*scale*6.25 + "%";
  }

  Game.basketView = (canvas, baskets, fruit, bins, items) => {
    const stage = canvas.parentElement;
    stage.prepend(paint(1600,800,tabletop));
    const T = window.THREE;
    const context = T && canvas.getContext("webgl2",{alpha:true,antialias:true});
    if (!context) return flatView(baskets, fruit, bins, items);
    const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-8,8,4,-4,.1,80);
    const pitch = .82;
    const sin = Math.sin(pitch), cos = Math.cos(pitch);
    camera.position.set(0,30*sin,30*cos);
    camera.lookAt(0,0,0);
    const sun = new T.DirectionalLight(0xfff2df,2.15);
    sun.position.set(-4,8,4);
    scene.add(sun,new T.HemisphereLight(0xfff9ec,0xf1c6ab,1.87));
    const models = buildModels(T);
    const tubs = baskets.map((bin,i) => {
      const tub = models.basket(bin);
      tub.group.rotation.y = i ? -.13 : .15;
      scene.add(tub.group);
      return tub;
    });
    const piles = fruit.map((item,i) => {
      const pile = new T.Group();
      pile.position.set(5*i-6.1,0,3.18/sin);
      const scale = [.57,.59,.61][i];
      pile.scale.setScalar(scale);
      scene.add(pile);
      for (let n=0; n<item.count; n++) {
        const piece = models.fruit[i].clone();
        if (i === 0) piece.position.set((n%4-1.5)*.92,0,(Math.floor(n/4)-.5)*.95);
        if (i === 1) piece.position.set((n-1.5)*.94,0,0);
        if (i === 2) piece.position.set((n-1)*.64,n*.46,0);
        piece.rotation.y = i === 1 ? 1.28 : n*.12;
        pile.add(piece);
      }
      return pile;
    });
    let frame, layout, lastTime;
    const pieces = new Map();
    const flights = [];
    function fly(object, destination, reverse) {
      const start = object.getWorldPosition(new T.Vector3());
      scene.attach(object);
      flights.push({
        object, start, destination, reverse, time:performance.now(),
        scale:object.scale.x, rotation:object.quaternion.clone()
      });
    }
    function draw(time) {
      const delta = T.MathUtils.clamp(time-lastTime,0,80);
      lastTime = time;
      let moving = false;
      tubs.forEach(({group},i) => {
        const [targetX,targetScale] = layout[i];
        const ease = 1 - Math.exp(-delta/92);
        const x = T.MathUtils.lerp(group.position.x,targetX,ease);
        const scale = T.MathUtils.lerp(group.scale.x,targetScale,ease);
        if (Math.abs(targetX-x) > .002) moving = true;
        group.scale.setScalar(scale);
        group.position.set(x,0,(-1.26 + (i ? .29 : .64)*scale)/sin);
        positionButton(bins[i],x,scale,baskets[i].width);
      });
      for (let i = flights.length-1; i >= 0; i--) {
        const {object,start,destination,reverse,time:launch,scale,rotation} = flights[i];
        const elapsed = Math.max(0,time-launch);
        const t = Math.min(elapsed/240,1);
        const end = destination.getWorldPosition(new T.Vector3());
        const size = destination.getWorldScale(new T.Vector3()).x;
        object.scale.setScalar(T.MathUtils.lerp(scale,size,t));
        object.position.lerpVectors(start,end,t);
        object.quaternion.slerpQuaternions(rotation,destination.getWorldQuaternion(new T.Quaternion()),t);
        object.position.y += Math.sin(t*Math.PI)*2.7;
        if (elapsed > 240 && elapsed < 340) {
          object.position.y += Math.sin((elapsed-240)*Math.PI/100)*.1;
        }
        if (elapsed >= 340) {
          scene.remove(object);
          if (!reverse) destination.add(object);
          object.position.set(0,0,0);
          object.quaternion.identity();
          object.scale.setScalar(1);
          flights.splice(i,1);
        }
      }
      renderer.render(scene,camera);
      frame = moving || flights.length ? requestAnimationFrame(draw) : null;
    }
    function requestDraw() {
      if (!frame) {
        lastTime = performance.now()-16;
        frame = requestAnimationFrame(draw);
      }
    }
    const resize = new ResizeObserver(() => {
      const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio,2));
      if (width) renderer.setSize(width,width/2,false);
      requestDraw();
    });
    resize.observe(canvas);
    const ray = new T.Raycaster();
    function pick(event, basket) {
      if (!event.detail || event.target.closest("span")) return;
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera({
        x: 2 * (event.clientX - rect.left) / rect.width - 1,
        y: 1 - 2 * (event.clientY - rect.top) / rect.height
      }, camera);
      let nearest = Infinity;
      let picked;
      for (const [move, slot] of pieces) {
        if (!slot.visible || move.basket !== basket) continue;
        const hit = ray.intersectObject(slot,true).find(hit => !hit.object.material.transparent);
        if (hit && hit.distance < nearest) {
          nearest = hit.distance;
          picked = move;
        }
      }
      return picked;
    }
    function update(moves,selected,remaining,bottomOnly) {
      const initial = !layout;
      layout = layoutFor(selected);
      tubs.forEach(({group,lip},i) => {
        if (initial) {
          group.position.x = layout[i][0];
          group.scale.setScalar(layout[i][1]);
        }
        lip.material.emissive.set(i === selected ? 0xffa625 : 0);
      });
      piles.forEach((pile,i) => pile.children.forEach((object,n) => object.visible = n < remaining[i]));
      const undo = pieces.size === moves.length + 1;
      for (const [move,slot] of pieces) {
        if (moves.includes(move)) continue;
        const flying = flights.findIndex(f => f.destination === slot);
        if (flying >= 0) scene.remove(flights.splice(flying,1)[0].object);
        if (slot.children.length && undo) {
          fly(slot.children[0],piles[move.type].children[remaining[move.type]-1],true);
        }
        slot.removeFromParent();
        pieces.delete(move);
      }
      for (const move of moves) {
        if (pieces.has(move)) continue;
        const {basket,type,x,z,width,depth,layer} = move;
        const bin = baskets[basket];
        const slot = new T.Group();
        slot.position.set(x+(width-bin.width)/2,layer*.85,z+(depth-bin.depth)/2);
        tubs[basket].group.add(slot);
        pieces.set(move,slot);
        const piece = models.fruit[type].clone();
        slot.rotation.y = depth > width ? Math.PI/2 : 0;
        if (initial) slot.add(piece);
        else {
          piles[type].children[remaining[type]].add(piece);
          fly(piece,slot,false);
        }
      }
      for (const [move,slot] of pieces) slot.visible = !bottomOnly || move.layer === 0;
      requestDraw();
    }
    function dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      models.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return {update,pick,dispose};
  };

  // Keep the bridge passable on browsers with WebGL disabled.
  function flatView(baskets, fruit, bins, items) {
    items.forEach((button,i) => {
      const image = new Image();
      image.src = Game.image(fruit[i].asset);
      image.alt = "";
      button.prepend(image);
    });
    const trays = baskets.map((bin,i) => {
      const layers = Array.from({length:bin.layers},() => {
        const layer = document.createElement("div");
        layer.style.gridTemplateColumns = "repeat("+bin.width+",1fr)";
        layer.style.gridTemplateRows = "repeat("+bin.depth+",1fr)";
        layer.style.aspectRatio = bin.width+"/"+bin.depth;
        return layer;
      });
      const tray = document.createElement("div");
      tray.className = "flat-tray";
      tray.append(...layers);
      bins[i].prepend(tray);
      return layers;
    });
    const targets = new WeakMap();
    function update(moves,selected,remaining,bottomOnly) {
      trays[0][1].style.visibility = bottomOnly ? "hidden" : "";
      layoutFor(selected).forEach(([x,scale],i) => positionButton(bins[i],x,scale,baskets[i].width));
      trays.flat().forEach(layer => layer.replaceChildren());
      for (const move of moves) {
        const image = new Image();
        image.src = Game.image(fruit[move.type].asset);
        image.alt = fruit[move.type].name;
        targets.set(image,move);
        image.style.gridArea = [move.z+1,move.x+1,"span "+move.depth,"span "+move.width].join("/");
        trays[move.basket][move.layer].append(image);
      }
    }
    return {update,pick:event => targets.get(event.target),dispose() {}};
  }
})();
