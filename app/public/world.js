'use strict';
function makeWorld(renderer){
  const T=THREE;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.09,220);
  scene.fog=new T.FogExp2(0x19302e,.010);
  const materials=new Map(),geometries=new Map(),artCache=new Map();
  function mat(c,metal=.25,rough=.39){
    const key=c+'|'+metal+'|'+rough;
    if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough}));
    return materials.get(key);
  }
  function lit(color){const key='light'+color;if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({color}));return materials.get(key);}
  function form(key,f){if(!geometries.has(key))geometries.set(key,f());return geometries.get(key);}
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function piece(p,geo,m,x=0,y=0,z=0){const v=new T.Mesh(geo,m);v.position.set(x,y,z);p.add(v);return v;}
  function box(p,x,y,z,w,h,d,m,r=0){
    if(r)return piece(p,form([w,h,d,r].join(','),()=>new T.RoundedBoxGeometry(w,h,d,3,r)),m,x,y,z);
    const v=piece(p,form('unit',()=>new T.BoxGeometry()),m,x,y,z);v.scale.set(w,h,d);return v;
  }
  function ball(p,x,y,z,a,b,c,m){const v=piece(p,form('ball',()=>new T.SphereGeometry(1,32,20)),m,x,y,z);v.scale.set(a,b,c);return v;}
  function tube(p,x,y,z,r,thick,m,angle=Math.PI*2){
    return piece(p,form([r,thick,angle].join(':'),()=>new T.TorusGeometry(r,thick,12,100,angle)),m,x,y,z);
  }
  function cyl(p,x,y,z,r,h,m,rTop=r){return piece(p,form([r,rTop,h].join('/'),()=>new T.CylinderGeometry(rTop,r,h,64)),m,x,y,z);}
  function flat(p,x,y,z,w,h,m){const plane=piece(p,form('plane',()=>new T.PlaneGeometry(1,1)),m,x,y,z);plane.scale.set(w,h,1);return plane;}
  function texture(canvas){const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;}
  function sheetTex(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return texture(c);}
  const dark=mat('#1b3035',.43),steel=mat('#648387',.6),black=mat('#0d1a22',.35),bone=mat('#afc3b9',.48);
  const teal=mat('#25a99f',.38,.26), orange=mat('#f39b42',.58,.27);
  const light=lit('#aaffd6');
  scene.add(new T.HemisphereLight(0xd2fff0,0x92a6ab,1.8));
  for(const [color,power,x,y,z] of [[0xffddd0,3,-7,14,9],[0x4effd4,3.8,7,9,-14],[0xc1ebff,1.7,-8,3,-1]]){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
  }
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0}},vertexShader:
    'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
    varying vec3 v;uniform float time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(v);float a=atan(d.x,-d.z);float h=d.y;
      vec3 c=mix(vec3(.13,.25,.25),vec3(.014,.028,.061),smoothstep(-.05,.48,h));
      float n=noise(vec2(a*2.,h*6.))*.65+noise(vec2(a*5.,h*11.))*.35;
      float wave=.13+.09*sin(a*2.7+.3)+.09*sin(a*1.6)+.015*sin(a*14.);
      float ribbon=exp(-abs(h-wave)*16.)*(.46+.54*noise(vec2(a*28.+time*.035,h*2.)));
      c+=ribbon*vec3(.038,.24,.14)*smoothstep(-.12,.1,h);c+=vec3(.02,.032,.04)*(n-.5);
      vec2 uv=vec2(a*160.,h*210.);float star=step(.992,hash(floor(uv)))*exp(-length(fract(uv)-.5)*7.);
      c+=star*vec3(.8,.87,.82)*smoothstep(.012,.22,h);
      gl_FragColor=vec4(c,1.);}`});
  const sky=piece(scene,new T.SphereGeometry(155,64,28),skyMat);
  // A continuous horizon keeps the view coherent when the visitor turns around.
  for(let layer=0;layer<3;layer++){
    const verts=[],colors=[],radius=90-layer*12;
    const point=i=>{const a=i/240*Math.PI*2;const h=(1.1+Math.sin(a*7+layer)*.65+Math.cos(a*11-layer)*.48+Math.sin(a*27+layer)*.24+Math.cos(a*57)*.105)*(4.2-layer*.9);return [Math.sin(a)*radius,h-2.6,Math.cos(a)*radius];};
    for(let i=0;i<240;i++){const a=point(i),b=point(i+1),c=[a[0]*.91,-4,a[2]*.91],d=[b[0]*.91,-4,b[2]*.91];verts.push(...a,...b,...c,...b,...d,...c);
      const tint=new T.Color(['#304c50','#263f43','#192e34'][layer]);tint.multiplyScalar(.93+.07*Math.sin(i*.27));for(let j=0;j<6;j++)colors.push(tint.r,tint.g,tint.b);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));piece(scene,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
  }
  const reflector=new T.Reflector(new T.PlaneGeometry(38,40),{color:0x788b87,textureWidth:896,textureHeight:512,clipBias:.004,multisample:0});
  reflector.rotation.x=-Math.PI/2;reflector.position.y=-.025;scene.add(reflector);
  const flooring=sheetTex(512,512,(c,w,h)=>{
    c.fillStyle='#19282d';c.fillRect(0,0,w,h);
    for(let i=0;i<7800;i++){c.fillStyle=i%2?'rgba(147,171,166,.055)':'rgba(0,5,12,.09)';c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*8,1);}
    c.strokeStyle='#344349';c.lineWidth=2;c.strokeRect(2,2,508,508);
    c.strokeStyle='#53615e';c.lineWidth=1;c.beginPath();c.moveTo(6,23);c.lineTo(6,6);c.lineTo(23,6);c.stroke();
  });
  flooring.wrapS=flooring.wrapT=T.RepeatWrapping;flooring.repeat.set(13,14);
  const surface=flat(scene,0,-.013,0,38,40,new T.MeshBasicMaterial({map:flooring,transparent:true,opacity:.83,depthWrite:false}));surface.rotation.x=-Math.PI/2;surface.renderOrder=1;
  box(scene,0,-.37,0,38,.65,40,dark);
  const glowMap=sheetTex(128,128,(c,w,h)=>{const a=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);a.addColorStop(0,'white');a.addColorStop(.24,'#ffffff83');a.addColorStop(1,'#ffffff00');c.fillStyle=a;c.fillRect(0,0,w,h);});
  function pool(parent,x,z,w,d,color,opacity=.39){
    const m=new T.MeshBasicMaterial({map:glowMap,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});
    const v=flat(parent,x,.016,z,w,d,m);v.rotation.x=-Math.PI/2;v.renderOrder=2;
  }
  function groundLine(p,x1,z1,x2,z2,width,m){
    const length=Math.hypot(x2-x1,z2-z1),s=box(p,(x1+x2)/2,.008,(z1+z2)/2,width,.014,length,m);
    s.rotation.y=Math.atan2(x2-x1,z2-z1);
  }
  // Rasterising titles into each portal keeps their perspective and reflections.
  function displayArt(key,title,kicker,round){
    const id=[key,title,kicker,round].join('|');if(artCache.has(id))return artCache.get(id);
    const w=1024,h=round?1024:620,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
    const tex=texture(c);const img=new Image();
    function draw(){
      ctx.fillStyle='#17282a';ctx.fillRect(0,0,w,h);
      if(img.naturalWidth){const scale=Math.max(w/img.width,h/img.height);ctx.drawImage(img,(w-img.width*scale)/2,(h-img.height*scale)/2,img.width*scale,img.height*scale);}
      if(!title&&!kicker){tex.needsUpdate=true;return;}
      const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#06101515');grad.addColorStop(.37,'#06101532');grad.addColorStop(.68,'#071219c5');grad.addColorStop(1,'#040c12f2');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      ctx.textAlign=round?'center':'left';const x=round?w/2:54;ctx.fillStyle='#d2f3d9';ctx.font='600 '+(round?25:22)+'px Space,Arial';ctx.fillText(kicker,x,h*(round?.58:.72),w*.78);
      ctx.fillStyle='#f8fff2';ctx.font='650 '+(round?87:70)+'px Space,Arial';ctx.fillText(title,x,h*(round?.68:.87),w*.88);tex.needsUpdate=true;
    }
    img.onload=draw;img.src=LAB_ART[key];draw();document.fonts.ready.then(draw);
    const m=new T.MeshBasicMaterial({map:tex});artCache.set(id,m);return m;
  }
  const scenes={},targets={},windows=[];
  function lettering(text,ink='#dcf3e7'){
    const tex=sheetTex(1024,180,(ctx,width,height)=>{
      ctx.fillStyle=ink;ctx.font='650 124px Space,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,width/2,height*.53,width*.96);
    });
    return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide});
  }
  const halo=sheetTex(512,512,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    for(const [a,b] of [[0,0],[.57,0],[.67,.04],[.74,.19],[.77,.52],[.79,.22],[.84,.045],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  function makePortal(p,x,z,id,angle=0,back=false){
    const room=ROOMS[id],g=group(p,x,0,z);g.rotation.y=angle;
    const r=back?1.95:2.86,y=r*.87,c=back?'#8ecfcb':room.color;
    const m=lit(c);
    tube(g,0,y,0,r,.20,black);tube(g,0,y,.09,r+.17,.075,steel);
    tube(g,0,y,.18,r-.07,.06,m);tube(g,0,y,.09,r+.34,.019,m);
    // Detached arc segments and radial fasteners give the gate a mechanical shell.
    for(let j=0;j<4;j++){const arc=tube(g,0,y,.03,r+.32,.106,dark,1.32);arc.rotation.z=j*Math.PI/2+.11;}
    const ticks=new T.InstancedMesh(form('unit',()=>new T.BoxGeometry()),steel,48);
    const dummy=new T.Object3D();
    for(let j=0;j<48;j++){const a=j*Math.PI/24;dummy.position.set(Math.sin(a)*(r+.24),y+Math.cos(a)*(r+.24),.135);dummy.rotation.z=-a;dummy.scale.set(.026,j%4?.085:.19,.08);dummy.updateMatrix();ticks.setMatrixAt(j,dummy.matrix);}
    g.add(ticks);
    const art=back?displayArt('studio','Ingresso','TORNA ALLO STUDIO',true):displayArt(room.art,room.name,({web:'DESIGN   /   WEB',projects:'PROGETTI DI ATTILA LAB',tools:'APP   /   STRUMENTI'})[id],true);
    const windowMesh=piece(g,form('disc'+r,()=>new T.CircleGeometry(r-.12,96)),art,0,y,-.09);
    if(!back)windows.push({mesh:windowMesh,id,r});
    const aura=flat(g,0,y,.10,r*2.7,r*2.7,new T.MeshBasicMaterial({map:halo,color:c,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending}));
    aura.renderOrder=2;
    const sign=group(g,0,y+r+.58,.01);
    box(sign,0,0,0,back?2.45:3.85,.68,.14,black,.15);
    flat(sign,0,.01,.081,back?2.08:3.35,.55,lettering(back?'Ingresso':room.name));
    box(sign,0,-.335,.06,1.34,.024,.075,m);
    [-1,1].forEach(k=>{box(g,k*(r-.55),.20,0,.53,.42,1.35,dark,.08);box(g,k*(r-.55),.43,.2,.34,.035,.68,m);});
    pool(g,0,1.5,r*3.0,r*2.4,c,.42);
    return {x,z,group:g,kind:'portal',id,angle,radius:r};
  }
  function column(p,x,z,height,color){box(p,x,height/2,z,.30,height,.58,dark,.04);box(p,x,height/2,z+.32,.049,height*.91,.03,lit(color));}
  function createHall(){
    const g=group(scene);scenes.lobby=g;targets.lobby=[];
    PORTALS.forEach((id,i)=>{const x=(i-1)*7.65,z=i===1?-8.7:-5.75;
      targets.lobby.push(makePortal(g,x,z,id,(1-i)*.15));
      groundLine(g,x-.32,z+.6,x*.42,4,.034,lit(ROOMS[id].color));
      groundLine(g,x+.32,z+.6,x*.42+.2,4,.024,steel);
    });
    for(const side of [-1,1]){
      for(let j=0;j<8;j++){
        const z=14-j*4.4,h=4+Math.sin(j*.7)*1.8;
        column(g,side*16,z,h,'#80b7ad');
        if(j<7)box(g,side*16,.65,z-2.2,.09,.07,4.4,bone);
      }
    }
    const landing=tube(g,0,.018,6,2.1,.023,lit('#91bba7'));landing.rotation.x=-Math.PI/2;
  }
  // The promenade follows the front edge of the closest plinth.
  const galleryZ=-2.85;
  const galleryLayout={
    sport:[-10.95,-4.45,.16],fzero:[-6.65,-3.04,.10],
    social:[-2.20,-3.67,.045],gestionali:[2.15,galleryZ,-.045],
    landing:[6.65,-4.40,-.11],banda:[10.95,-3.25,-.16]
  };
  const wallMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const wallViews=[];
  const wallLoader=new T.TextureLoader();
  function projectPrint(parent,x,y,z,width,height,key,phase,overlay=false){
    // Fit each photograph to the luminous strip without stretching it.
    const material=new T.MeshBasicMaterial({color:'#748783',transparent:overlay,depthWrite:!overlay});
    if(overlay)material.opacity=0;
    const panel=flat(parent,x,y,z,width,height,material);
    wallLoader.load(LAB_ART[key],texture=>{
      texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      const ratio=texture.image.width/texture.image.height/(width/height);
      texture.repeat.set(Math.min(1,1/ratio)*.96,Math.min(1,ratio)*.96);
      texture.offset.set((1-texture.repeat.x)/2,(1-texture.repeat.y)/2);
      material.map=texture;material.needsUpdate=true;
      wallViews.push({texture,phase,overlay,material});
    });
    return panel;
  }
  scene.onBeforeRender=()=>{
    if(!scenes.projects?.visible)return;
    const still=wallMotion.matches,seconds=performance.now()*.001;
    for(const view of wallViews){
      const {texture,phase,overlay,material}=view;
      const drift=still?0:Math.sin(seconds*.115+phase);
      texture.offset.x=(1-texture.repeat.x)*(.5+.32*drift);
      if(overlay)material.opacity=still?0:T.MathUtils.smoothstep(Math.sin(seconds*.23+phase),-.52,.52);
    }
  };
  function makeProjectScreen(parent,entry,index){
    const id=ROOMS.projects.ids[index];
    const [x,z,angle]=galleryLayout[id]||[0,-8,0];
    const g=group(parent,x,0,z),accent=lit(ROOMS.projects.color);
    g.rotation.y=angle;
    cyl(g,0,.10,0,1.76,.20,black);
    cyl(g,0,.211,0,1.72,.035,accent);
    cyl(g,0,.27,0,1.72,.09,dark);
    box(g,0,.38,.06,1.66,.14,.83,steel,.06);
    box(g,0,1.23,-.09,.36,1.70,.30,steel,.07);
    const display=group(g,0,2.72,0);
    box(display,0,0,-.09,3.54,2.24,.25,steel,.10);
    box(display,0,0,.02,3.49,2.19,.17,black,.09);
    const artKey=id==='landing'&&LAB_ART.websites?'websites':entry.art;
    flat(display,0,.17,.109,3.31,1.60,displayArt(artKey,'','',false));
    flat(display,0,-.80,.111,3.12,.36,lettering(entry.name));
    box(display,0,-1.052,.105,.52,.021,.015,accent);
    return {group:g,display,kind:'exhibit',index,wall:true,screen:true,x,z,angle,radius:1.76};
  }
  function makeExhibit(parent,room,e,i,count){
    const x=(i-(count-1)/2)*(count===2?9.6:7.7),z=i===1 && count===3?-6.5:-4.8;
    const g=group(parent,x,0,z);g.rotation.y=-x*.035;
    const c=ROOMS[room].color,m=lit(c);
    cyl(g,0,.12,0,2.55,.23,black);cyl(g,0,.246,0,2.49,.045,m);cyl(g,0,.30,0,2.52,.08,dark);
    box(g,0,1.45,-.08,.44,2.24,.38,steel,.10);
    box(g,0,2.95,0,5.08,3.22,.31,black,.12);
    flat(g,0,2.96,.163,4.82,2.90,displayArt(e.art,e.name,e.type,false));
    const captions={
      studio:'Siti web da 99 €',servizi:'Siti, app, gestionali e automazioni',corsi:'Chiedi un percorso su misura',
      frigo:'Dal frigo alla lista della spesa',prompt:'Trasforma gli appunti in un piano',conti:'Scopri quanto spendi al mese'
    };
    const caption=captions[ROOMS[room].ids[i]];
    flat(g,0,1.66,.171,4.05,.30,lettering(caption,'#9bffdf'));
    box(g,0,1.45,.19,4.60,.033,.07,m);
    pool(g,0,1.2,6.8,5.8,c,.33);
    // Each project has a physical object on its plinth alongside the original artwork.
    const desk=group(g,0,.36,1.0);
    if(room==='web'){
      const laptop=group(desk,0,.30,0);box(laptop,0,-.10,.10,1.72,.13,.98,steel,.06);
      const screen=group(laptop,0,.37,-.31);screen.rotation.x=-.14;
      box(screen,0,0,0,1.62,1.00,.085,black,.06);
      flat(screen,0,0,.047,1.49,.86,displayArt(e.art,'','',false));
      for(let j=0;j<3;j++)box(laptop,0,-.025,-.03+j*.12,1.24,.015,.07,dark);
    }else{
      const phone=group(desk,0,.39,0);phone.rotation.x=-.45;
      box(phone,0,0,0,.66,1.12,.10,black,.08);
      flat(phone,0,.02,.058,.54,.91,displayArt(e.art,'','',false));
      box(desk,0,.05,.01,.9,.09,.55,steel,.04);
    }
    return {x,z,group:g,kind:'exhibit',index:i,angle:g.rotation.y,radius:2.5};
  }
  function roomShell(id){
    const r=ROOMS[id],g=group(scene);scenes[id]=g;g.visible=false;
    targets[id]=r.entries.map((e,i)=>id==='projects'?makeProjectScreen(g,e,i):makeExhibit(g,id,e,i,r.entries.length));
    const accent=lit(r.color);
    for(const k of [-1,1]){
      for(let j=0;j<7;j++){
        const z=12-j*4.4;column(g,k*14,z,7.8,r.color);
        const beam=box(g,k*11.5,8.35,z,5.5,.20,.43,steel);beam.rotation.z=k*-.2;
        box(g,k*13.9,1.1,z-1.6,.21,2.2,2.9,dark);
      }
      groundLine(g,k*11.3,-13,k*11.3,12,.042,accent);
    }
    if(id==='projects'){
      // An overhead oculus frames the sports and game exhibits.
      for(let i=0;i<3;i++){const hoop=tube(g,0,8.5+i*.22,-4,6.4+i*.3,i===1?.06:.14,i===1?accent:steel);hoop.rotation.x=Math.PI/2;}
    }else if(id==='tools'){
      for(let j=0;j<6;j++){const rail=box(g,0,8.4,-12+j*3.5,22,.12,.19,dark);box(rail,0,-.55,0,.80,.1,.32,accent);}
    }else{
      for(let j=0;j<11;j++){const fin=box(g,-12+j*2.4,6.6,-11.8,.12,5.6,.7,dark);fin.rotation.z=-.20;}
      box(g,0,8.35,-12,28,.06,.15,accent);
    }
    for(let j=0;j<12;j++){box(g,-13.75+j*2.5,1.8,-13.7,2.42,3.6,.30,dark);box(g,-13.75+j*2.5,3.63,-13.7,2.40,.045,.30,accent);}
    // Glazed side galleries carry artwork from the projects on either side of the main floor.
    for(const side of [-1,1]){
      const flank=group(g,side*14.15,0,-1.7);flank.rotation.y=-side*Math.PI/2;
      for(let j=0;j<3;j++){
        const sx=(j-1)*7.4;
        box(flank,sx,4.25,-.25,7.23,7.95,.36,black);
        if(id==='projects'){
          const images=side<0?['sports','coach','campo']:['brera','spazio2','magazzino'];
          projectPrint(flank,sx,4.90,-.05,6.70,2.77,images[j],j+side);
          box(flank,sx,3.43,-.04,6.70,.035,.08,steel);
          continue;
        }
        const wallIndex=j;
        const entry=r.entries[wallIndex];
        const mural=flat(flank,sx,4.70,-.055,6.85,4.81,displayArt(entry.art,entry.name,'',false));
        flank.updateWorldMatrix(true,true);
        const wp=mural.getWorldPosition(new T.Vector3());
        targets[id].push({x:wp.x,z:wp.z,group:mural,kind:'exhibit',wall:true,index:wallIndex,angle:flank.rotation.y,radius:1});
        box(flank,sx,2.18,.01,6.9,.05,.09,accent);
        for(let l=0;l<3;l++)box(flank,sx,1.76-l*.18,.01,6.9,.055,.10,steel);
        box(flank,sx,7.53,.08,6.95,.075,.16,bone);
      }
    }
    const backdrop=group(g,0,4.35,-14.05);
    box(backdrop,0,-.65,0,27,6.6,.38,black,.18);
    for(let n=0;n<27;n++)box(backdrop,n-13,-.54,.23,.076,6.3,.22,dark);
    if(id==='projects'){
      const printWidth=7.92;
      projectPrint(backdrop,-8.30,1.12,.42,printWidth,2.54,'spazio2',1.8);
      projectPrint(backdrop,0,1.12,.42,printWidth,2.54,'coach',0);
      projectPrint(backdrop,0,1.12,.43,printWidth,2.54,'studio',0,true);
      projectPrint(backdrop,8.30,1.12,.42,printWidth,2.54,'sports',3.4);
    }else flat(backdrop,0,1.28,.48,16,2.48,lettering(({web:'ATTILA LAB',tools:'UN REGALO PER TE'})[id],r.color));
    box(backdrop,0,2.88,.18,25,.07,.38,accent);
    if(id==='web'){
      // Stylised studio hosts lead back to the studio introduction.
      for(const [x,z,jacket,skin] of [[-4.1,2.0,'#427e74','#ad795e'],[4.2,1.0,'#c48560','#bd8a68']]){
        const person=group(g,x,0,z);person.rotation.y=x<0?.29:-.32;
        for(const k of [-1,1]){
          box(person,k*.15,.49,0,.24,.87,.27,dark,.08);
          box(person,k*.15,.12,.07,.29,.21,.38,black,.075);
          const sleeve=ball(person,k*.34,1.36,0,.13,.29,.14,mat(jacket));sleeve.rotation.z=k*.14;
          ball(person,k*.39,1.08,.015,.105,.15,.11,mat(skin));
        }
        box(person,0,1.31,0,.68,.83,.44,mat(jacket),.13);
        ball(person,0,1.99,0,.26,.30,.23,mat(skin));ball(person,0,2.15,-.025,.262,.17,.23,dark);
        for(const k of [-1,1])ball(person,k*.088,2.0,.21,.024,.027,.014,black);
        targets[id].push({x,z,group:person,kind:'exhibit',index:0,angle:0,radius:.52,wall:true});
      }
    }
    targets[id].push(makePortal(g,0,13,'lobby',Math.PI,true));
  }
  createHall();PORTALS.forEach(roomShell);
  const player=group(scene),body=group(player);
  const {head,joints,setBlink,poseWalk}=buildAttilaAvatar(T,body);
  const shadow=flat(player,0,.023,0,2.1,1.4,new T.MeshBasicMaterial({map:glowMap,color:'#000000',transparent:true,opacity:.86,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.renderOrder=3;
  // Bake real views of the three galleries into the gateways after their artwork loads.
  // This keeps the portal previews affordable even on a phone.
  let baked=false;
  function bakeWindows(){
    if(baked)return;
    baked=true;
    const visibility=Object.fromEntries(Object.entries(scenes).map(([k,v])=>[k,v.visible]));
    const active=renderer.getRenderTarget();player.visible=false;
    const preview=new T.PerspectiveCamera(54,1,.1,180);
    preview.position.set(0,2.85,9.3);preview.lookAt(0,2.25,-5);preview.updateMatrixWorld();
    for(const entry of windows){
      Object.entries(scenes).forEach(([k,v])=>v.visible=k===entry.id);
      const target=new T.WebGLRenderTarget(640,640,{samples:0});
      renderer.setRenderTarget(target);renderer.render(scene,preview);
      entry.mesh.material=new T.MeshBasicMaterial({map:target.texture});
    }
    renderer.setRenderTarget(active);player.visible=true;
    Object.entries(scenes).forEach(([k,v])=>v.visible=visibility[k]);
  }
  Promise.all(Object.values(LAB_ART).map(src=>{const img=new Image();img.src=src;return img.decode().catch(()=>{});})).then(()=>document.fonts.ready).then(()=>requestAnimationFrame(bakeWindows));
  return {galleryZ,scene,camera,player,body,head,setBlink,joints,poseWalk,targets,scenes,sky,skyMat};
}

