'use strict';
function startLab(){
  const T=THREE,host=$('#world'),button=$('#interact'),stick=$('#stick');
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2.25));
  host.append(renderer.domElement);
  const w=makeWorld(renderer),{camera,scene,player,body,head,joints}=w;
  const keys=new Set(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
  const welcomePosition=new T.Vector3(),welcomeLook=new T.Vector3();
  const cameraGoal=new T.Vector3(),look=new T.Vector3(),point=new T.Vector3();
  const hud={place:$('#place'),section:$('#section'),title:$('#roomTitle'),sub:$('#subtitle')};
  let yaw=0,pitch=.08,goal=null,near=null,busy=false,phase=0,motion=0,clock=0,joyX=0,joyY=0;
  let viewYaw=0,viewPitch=.08,travelFrame=0;
  let velocityX=0,velocityZ=0,lastHeading=0;
  let compact=false,slowFrames=0,pixelRatio=renderer.getPixelRatio(),transitionTimer;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lab=$('#lab'),welcome=$('#welcome'),next=$('#tour-next');
  let intro='off',portraitMix=0,departure=0,guided=param('tour')==='1'&&param('room')==='web';
  const tourStops=['web','projects','tools'];
  const roomScreens=Object.fromEntries(tourStops.map(room=>[
    room,w.targets[room].filter(t=>t.kind==='exhibit'&&(!t.wall||t.screen)).sort((a,b)=>a.x-b.x)
  ]));
  const prevScreen=$('#screen-prev'),nextScreen=$('#screen-next'),openScreen=$('#screen-open');
  function nearestScreen(){
    const x=goal?.browse?goal.x:player.position.x;
    return roomScreens[activeRoom]?.reduce((best,t)=>Math.abs(t.x-x)<Math.abs(best.x-x)?t:best);
  }
  openScreen.onclick=()=>{const t=nearestScreen();if(t&&!busy)choose(t);};
  function adjacentScreen(direction){
    const screens=roomScreens[activeRoom];
    if(!screens)return null;
    return screens[screens.indexOf(nearestScreen())+direction];
  }
  function browse(direction){
    const screen=adjacentScreen(direction);
    if(busy||!screen)return;
    resetInput();goal={x:screen.x,z:4.7,browse:true};yaw=0;pitch=.08;
  }
  prevScreen.onclick=()=>browse(-1);nextScreen.onclick=()=>browse(1);
  function difference(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function resetInput(){keys.clear();joyX=joyY=0;stick.firstElementChild.style.transform='';}
  function walkTo(x,z,target=null){
    if(activeRoom==='lobby'){goal={x,z,target};return;}
    x=T.MathUtils.clamp(x,-13,13);z=T.MathUtils.clamp(z,activeRoom==='projects'?w.galleryZ+1.6:-12.5,15.2);
    const obstacles=w.targets[activeRoom].filter(t=>t.kind==='exhibit'&&!t.wall);
    const start={x:player.position.x,z:player.position.z},end={x,z};
    function clear(a,b){
      const vx=b.x-a.x,vz=b.z-a.z,length=vx*vx+vz*vz;
      return obstacles.every(o=>{
        const u=T.MathUtils.clamp(((o.x-a.x)*vx+(o.z-a.z)*vz)/(length||1),0,1);
        return Math.hypot(a.x+u*vx-o.x,a.z+u*vz-o.z)>=2.235;
      });
    }
    if(clear(start,end)){goal={x,z,target};return;}
    const points=[start,end];
    for(const o of obstacles)for(let j=0;j<12;j++){
      const a=j*Math.PI/6;points.push({x:o.x+Math.sin(a)*2.56,z:o.z+Math.cos(a)*2.56});
    }
    const costs=points.map(()=>Infinity),prev=points.map(()=>-1),used=new Set();
    costs[0]=0;
    while(used.size<points.length){
      let next=-1;
      for(let j=0;j<points.length;j++)if(!used.has(j)&&Number.isFinite(costs[j])&&(next===-1||costs[j]<costs[next]))next=j;
      if(next===1||next===-1)break;
      used.add(next);
      points.forEach((v,j)=>{if(used.has(j)||!clear(points[next],v))return;
        const cost=costs[next]+Math.hypot(v.x-points[next].x,v.z-points[next].z);
        if(cost<costs[j]){costs[j]=cost;prev[j]=next;}
      });
    }
    if(prev[1]===-1){goal=null;return;}
    let current={x,z,target};
    for(let j=prev[1];j>0;j=prev[j])current={...points[j],next:current};
    goal=current;
  }
  function aimAt(t){walkTo(t.x,t.z,t);}
  function cameraUpdate(){
    const base=(compact?7.4:7.25)+travelFrame*.75, vx=-Math.sin(viewYaw),vz=Math.cos(viewYaw);
    const px=player.position.x,pz=player.position.z;
    // Keep the chase distance constant. Clip scenery between the camera and
    // the visitor instead of pushing the camera into Attila's backpack.
    let clearBehind=base;
    for(const t of w.targets[activeRoom]){
      const sn=Math.sin(t.angle),cs=Math.cos(t.angle),delta=vx*sn+vz*cs;
      if(Math.abs(delta)<.001)continue;
      const along=-((px-t.x)*sn+(pz-t.z)*cs)/delta;
      if(along<=0 || along>=clearBehind)continue;
      const lateral=(px+along*vx-t.x)*cs-(pz+along*vz-t.z)*sn;
      if(Math.abs(lateral)<t.radius+.35)clearBehind=Math.max(0,along-.48);
    }
    if(activeRoom!=='lobby'){
      if(Math.abs(vx)>.001)clearBehind=Math.min(clearBehind,(Math.sign(vx)*13.65-px)/vx);
      if(vz<-.001)clearBehind=Math.min(clearBehind,(-13.1-pz)/vz);
    }
    cameraGoal.set(px+vx*base,2.95+viewPitch*4+.24*travelFrame,pz+vz*base);
    const ahead=3.2+travelFrame*1.35;
    look.set(px-vx*ahead,1.88+viewPitch*.5,pz-vz*ahead);
    if(portraitMix>0){
      const width=host.clientWidth,height=host.clientHeight,vertical=width/height<=1;
      const available=vertical?Math.max(145,welcome.offsetTop-56):height*.71;
      const size=Math.min(height*.69,available*.9);
      const distance=2.58*height/(2*Math.tan(camera.fov*Math.PI/360)*size);
      cameraGoal.lerp(welcomePosition.set(px,1.58,pz+distance),portraitMix);
      look.lerp(welcomeLook.set(px,1.27,pz),portraitMix);
      const targetY=vertical?(welcome.offsetTop+50)/2:height*.52;
      camera.setViewOffset(width,height,vertical?0:-width*.205*portraitMix,(height*.5-targetY)*portraitMix,width,height);
    }else if(camera.view?.enabled){camera.clearViewOffset();}
    camera.position.copy(cameraGoal);camera.lookAt(look);camera.updateMatrixWorld();
    const clip=portraitMix>0?.09:T.MathUtils.clamp(base-clearBehind,.09,base-1);
    if(Math.abs(camera.near-clip)>.015){camera.near=clip;camera.updateProjectionMatrix();}
    w.sky.position.copy(player.position);
  }
  function changeRoom(id,from=''){
    activeRoom=id;lab.dataset.room=id;renderer.domElement.style.cursor='';const r=ROOMS[id];
    Object.entries(w.scenes).forEach(([key,g])=>g.visible=key===id);
    resetInput();near=null;goal=null;button.hidden=true;velocityX=velocityZ=motion=lastHeading=0;
    const first=id==='projects'&&host.clientWidth<701?roomScreens.projects.find(t=>ROOMS.projects.ids[t.index]==='social'):null;
    yaw=viewYaw=travelFrame=0;pitch=viewPitch=.08;player.position.set(first?.x||0,.026,id==='lobby'?7.6:4.7);body.rotation.y=0;
    $('#screen-nav').hidden=id==='lobby';
    updateLens();
    $('#back-atrium').hidden=id==='lobby';
    hud.title.replaceChildren(document.createTextNode(r.title),Object.assign(document.createElement('span'),{textContent:'.'}));
    hud.place.textContent=r.name;hud.section.textContent=r.section;
    hud.sub.textContent=id==='lobby'?'Siti da 99 € · App e automazioni su misura · Corsi da 300 €':r.description;hud.sub.hidden=false;
    currentItem='';setSwitch();$('#quick').hidden=id!=='lobby';
    $('#studio-offer').hidden=id!=='lobby';
    bubble.hidden=true;
    if(id==='lobby'&&from&&!offered&&!compact){
      offered=true;say('Ti piacerebbe far visitare la tua attività in 3D?',true);
    }
    next.hidden=!guided||!tourStops.includes(id);
    if(!next.hidden){
      $('#studio-offer').hidden=true;
      next.textContent={web:'Avanti · I lavori →',projects:'Avanti · Il tuo regalo →',tools:'Concludi il tour'}[id];
    }
    cameraUpdate();
  }
  next.onclick=()=>{
    if(busy)return;
    const dest=tourStops[tourStops.indexOf(activeRoom)+1];
    if(!dest)guided=false;
    cross(dest||'lobby');
  };
  function cross(id){
    if(busy)return;busy=true;goal=null;resetInput();$('#fade').classList.add('on');
    const before=activeRoom;
    transitionTimer=setTimeout(()=>{
      changeRoom(id,before);$('#fade').classList.remove('on');busy=false;
    },reduced?30:205);
  }
  function choose(t){
    if(t.kind==='portal'){if(t.id==='lobby')cross('lobby');else aimAt(t);return;}
    resetInput();goal=null;exhibit(activeRoom,t.index);
  }
  navigate=id=>{
    if(busy)return;
    if(activeRoom===id)return;
    if(activeRoom==='lobby'){aimAt(w.targets.lobby.find(t=>t.id===id));return;}
    cross(id);
  };
  $('#back-atrium').onclick=()=>navigate('lobby');
  function action(){if(near){resetInput();if(near.kind==='portal')choose(near);else exhibit(activeRoom,near.index);}}
  button.onclick=action;
  const controlKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'];
  window.addEventListener('keydown',e=>{
    if(intro!=='off' || sheet.open || busy || e.ctrlKey || e.metaKey || e.altKey)return;
    const k=e.key.toLowerCase();
    if(controlKeys.includes(k)){e.preventDefault();keys.add(k);goal=null;}
    if(!e.repeat && (k==='e'||k==='enter') && near && (k!=='enter'||document.activeElement===document.body)){e.preventDefault();action();}
    if(k==='m' && !e.repeat){resetInput();showMap();}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',resetInput);
  sheet.addEventListener('close',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput();});
  const dom=renderer.domElement;
  let drag=null;
  dom.addEventListener('pointerdown',e=>{if(intro!=='off'||busy||drag||e.button!==0)return;dom.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};});
  dom.addEventListener('pointermove',e=>{
    if(!drag&&e.pointerType==='mouse'){
      const bounds=dom.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2),camera);
      dom.style.cursor=ray.intersectObjects(w.targets[activeRoom].map(t=>t.group),true).length?'pointer':'grab';
    }
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
    if(drag.moved){yaw-=(e.clientX-drag.lastX)*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.lastY)*.002,-.19,.64);goal=null;}
    drag.lastX=e.clientX;drag.lastY=e.clientY;
  });
  function clickScene(e){
    const bounds=dom.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2),camera);
    const list=w.targets[activeRoom];
    const hit=ray.intersectObjects(list.map(t=>t.group),true).find(h=>h.object.renderOrder!==2);
    if(hit){let p=hit.object;while(p){const t=list.find(t=>t.group===p);if(t){choose(t);return;}p=p.parent;}}
    if(ray.ray.intersectPlane(ground,point)&&Math.abs(point.x)<16&&Math.abs(point.z)<16){
      walkTo(point.x,point.z);
    }
  }
  dom.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&!busy)clickScene(e);drag=null;});
  dom.addEventListener('pointercancel',()=>drag=null);dom.addEventListener('lostpointercapture',()=>drag=null);
  let stickId=null;
  function stickMove(e){
    const r=stick.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/(r.width*.4),ry=(e.clientY-r.top-r.height/2)/(r.height*.4),n=Math.max(1,Math.hypot(rx,ry));
    joyX=rx/n;joyY=-ry/n;stick.firstElementChild.style.transform='translate('+joyX*23+'px,'+(-joyY*23)+'px)';
    goal=null;
  }
  stick.onpointerdown=e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(stickId);stickMove(e);};
  stick.onpointermove=e=>{if(e.pointerId===stickId)stickMove(e);};
  function stickEnd(){stickId=null;joyX=joyY=0;stick.firstElementChild.style.transform='';}
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=stickEnd;
  function updateLens(){
    const aspect=host.clientWidth/host.clientHeight;
    compact=aspect<.85;camera.aspect=aspect;
    // Keep a complete exhibit in frame on portrait screens.
    camera.fov=compact&&activeRoom!=='lobby'
      ? T.MathUtils.clamp(2*Math.atan(.235/aspect)*180/Math.PI,45,95)
      : compact?74:55;
    camera.updateProjectionMatrix();
  }
  function resize(){
    updateLens();
    renderer.setSize(host.clientWidth,host.clientHeight,false);cameraUpdate();
  }
  new ResizeObserver(resize).observe(host);
  const radar=$('#radar').getContext('2d');
  function drawRadar(){
    radar.clearRect(0,0,100,100);radar.save();radar.translate(50,50);
    radar.strokeStyle='#86c7ac38';radar.lineWidth=1;radar.beginPath();radar.arc(0,0,35,0,Math.PI*2);radar.stroke();
    for(const t of w.targets[activeRoom]){radar.fillStyle=t.kind==='portal'?'#aaf4a5':'#ffd192';radar.beginPath();radar.arc(t.x*2.7,t.z*2.7,3.8,0,Math.PI*2);radar.fill();}
    radar.translate(player.position.x*2.7,player.position.z*2.7);radar.rotate(yaw);radar.fillStyle='white';radar.beginPath();radar.moveTo(0,-7);radar.lineTo(4.5,4.5);radar.lineTo(0,2);radar.lineTo(-4.5,4.5);radar.closePath();radar.fill();radar.restore();
  }
  function advance(dt){
    const list=w.targets[activeRoom];
    let turn=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+joyX;
    let speed=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))+joyY;
    yaw+=turn*dt*2.24;
    let dx=Math.sin(yaw)*speed,dz=-Math.cos(yaw)*speed;
    let walkingDirection=null;
    const pace=keys.has('shift')?5.4:goal?4.7:3.75;
    if(goal){
      const vx=goal.x-player.position.x,vz=goal.z-player.position.z,dist=Math.hypot(vx,vz);
      if(dist<.18){
        if(goal.browse){yaw=0;lastHeading=0;}
        const t=goal.target;goal=goal.next||null;
        if(t?.kind==='portal'){cross(t.id);return;}
        if(t?.kind==='exhibit'){exhibit(activeRoom,t.index);return;}
      }else{
        const wanted=Math.atan2(vx,-vz);
        walkingDirection=wanted;
        yaw+=difference(goal.browse?0:wanted,yaw)*(1-Math.exp(-6*dt));
        const s=Math.min(1,dist/(pace*dt));dx=vx/dist*s;dz=vz/dist*s;
      }
    }
    const blend=1-Math.exp(-11*dt);
    velocityX+=(dx*pace-velocityX)*blend;
    velocityZ+=(dz*pace-velocityZ)*blend;
    const beforeX=player.position.x,beforeZ=player.position.z;
    let x=T.MathUtils.clamp(beforeX+velocityX*dt,activeRoom==='lobby'?-15.4:-13,activeRoom==='lobby'?15.4:13);
    let z=T.MathUtils.clamp(beforeZ+velocityZ*dt,activeRoom==='projects'?w.galleryZ+1.6:activeRoom==='lobby'?-15:-12.5,15.2);
    if(activeRoom!=='lobby'){
      for(const t of list.filter(t=>t.kind==='exhibit'&&!t.wall)){
        const vx=x-t.x,vz=z-t.z,d=Math.hypot(vx,vz);
        if(d<2.24 && d>.001){x=t.x+vx/d*2.24;z=t.z+vz/d*2.24;}
      }
    }
    player.position.x=x;player.position.z=z;
    // The trigger is a doorway plane rather than a proximity popup.
    for(const t of list.filter(t=>t.kind==='portal')){
      const s=Math.sin(t.angle),c=Math.cos(t.angle);
      const old=(beforeX-t.x)*s+(beforeZ-t.z)*c,next=(x-t.x)*s+(z-t.z)*c,lateral=(x-t.x)*c-(z-t.z)*s;
      if((old-.04)*(next-.04)<=0 && Math.abs(next-old)>.0001 && Math.abs(lateral)<t.radius*.73){cross(t.id);return;}
    }
    const moving=Math.hypot(x-beforeX,z-beforeZ)/Math.max(dt,.001);
    const heading=walkingDirection??(goal||speed||turn?yaw:lastHeading);
    const yawRate=difference(heading,lastHeading)/dt;
    lastHeading=heading;
    viewYaw+=difference(yaw,viewYaw)*(1-Math.exp(-11*dt));
    viewPitch+=(pitch-viewPitch)*(1-Math.exp(-12*dt));
    travelFrame+=((reduced?0:Math.min(1,moving/4.7))-travelFrame)*(1-Math.exp(-3.8*dt));
    const march=Math.max(moving,Math.min(.70,Math.abs(yawRate)*.31));
    const walking=Math.min(1,march/.95);
    motion=T.MathUtils.lerp(motion,walking,1-Math.exp(-12*dt));
    const stepLength=.22+.14*Math.min(1,moving/4.7);
    // One cycle travels twice the local foot excursion during its stance fraction.
    const strideDistance=2*stepLength*1.31/.54;
    const backwards=speed<0&&!goal;
    const cycleRate=(backwards?-1:1)*march/strideDistance;
    phase=(phase+Math.PI*2*(1+cycleRate*dt))%(Math.PI*2);
    body.rotation.y+=difference(-heading,body.rotation.y)*(1-Math.exp(-10*dt));
    w.poseWalk(phase,motion,stepLength,Math.max(-1,Math.min(1,yawRate)));
    body.rotation.z=0;
    head.rotation.z=-.055-Math.sin(phase)*motion*.012;
    head.rotation.y=-.052*Math.cos(phase)*motion;
    near=list.find(t=>!t.screen&&Math.hypot(t.x-x,t.z-z)<(t.kind==='portal'?3.5:3.85))||null;
    button.hidden=!near || Boolean(goal);
    $('#quick').hidden=activeRoom!=='lobby'||Boolean(near)||Boolean(goal)||busy;
    if(near&&!goal)button.textContent=near.kind==='portal'?(near.id==='lobby'?'Torna all’ingresso':'Entra · '+ROOMS[near.id].name):'Scopri '+ROOMS[activeRoom].entries[near.index].name;
    if(moving>.5 && (!bubble.contains(document.activeElement)))bubble.hidden=true;
    if(goal && moving<.02 && (Math.abs(dx)+Math.abs(dz)>.01))goal=null;
    if(roomScreens[activeRoom]){
      const selected=nearestScreen(),name=ROOMS[activeRoom].entries[selected.index].name;
      if(openScreen.dataset.exhibit!==name){
        openScreen.dataset.exhibit=name;openScreen.textContent=name;openScreen.setAttribute('aria-label','Apri '+name);
      }
      prevScreen.disabled=!adjacentScreen(-1);
      nextScreen.disabled=!adjacentScreen(1);
    }
    cameraUpdate();
  }
  const bubble=$('#bubble'),bubblePoint=new T.Vector3();let expires=0,offered=false;

  function say(message,offer=false){
    $('#speech').textContent=message;$('#bubble-offer').hidden=!offer;
    bubble.classList.toggle('offer',offer);bubble.hidden=false;
    expires=performance.now()+(offer?18000:6500);
  }
  function positionBubble(now){
    if(bubble.hidden)return;
    if(now>expires && !bubble.contains(document.activeElement)){bubble.hidden=true;return;}
    bubblePoint.set(player.position.x,2.44,player.position.z).project(camera);
    bubble.style.left='50%';bubble.style.top=T.MathUtils.clamp((.5-bubblePoint.y*.5)*100,33,66)+'%';
  }
  for(const key of ['projects','web','tools']){const b=node('button',ROOMS[key].name,$('#quick'));b.onclick=()=>navigate(key);}
  const initial=ITEMS[param('item')]?roomOf(param('item')):param('room');
  lab.classList.remove('booting','welcoming');welcome.hidden=true;
  changeRoom(PORTALS.includes(initial)?initial:'lobby');resize();
  if(ITEMS[param('item')])openItem(param('item'));else if(param('contatto'))contact(param('contatto'));
  function greet(){
    sheet.close();guided=false;changeRoom('lobby');
    intro='welcome';portraitMix=1;body.rotation.y=Math.PI+.25;welcome.hidden=false;
    lab.classList.add('welcoming');bubble.hidden=true;cameraUpdate();
  }
  function leaveWelcome(withTour){
    if(intro!=='welcome')return;
    try{sessionStorage.setItem('lab-welcome-seen','1');}catch{}
    guided=withTour;intro='turn';departure=performance.now();
    welcome.style.visibility='hidden';welcome.inert=true;
  }
  function animateWelcome(now){
    const t=intro==='welcome'?0:reduced?1:Math.min(1,(now-departure)/1050);
    const eased=t*t*(3-2*t);
    portraitMix=1-eased;body.rotation.y=(Math.PI+.25)*portraitMix;
    const wave=reduced?0:Math.sin(now*.003);
    head.rotation.z=-.105-portraitMix*(.045+.018*wave);
    w.poseWalk(0,0);head.rotation.y=0;
    const arm=joints[0].arm;arm.rotation.z=1.26-portraitMix*(1.66+.07*wave);
    joints[0].forearm.rotation.z=-portraitMix*(.93+.09*wave);
    if(!reduced){const blink=Math.min(1,.17+Math.abs((now%3800)-150)*.013);w.setBlink(portraitMix*(1-blink));}
    cameraUpdate();
    if(t<1)return;
    intro='off';welcome.hidden=true;welcome.inert=false;welcome.style.visibility='';
    lab.classList.remove('welcoming');
    $('#roomTitle').tabIndex=-1;$('#roomTitle').focus({preventScroll:true});
    if(guided)navigate('web');

  }
  for(const link of welcome.querySelectorAll('a'))link.onclick=e=>{
    if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();leaveWelcome(link.id==='start-tour');
  };
  window.addEventListener('lab:welcome',greet);
  let seen=false;
  try{seen=sessionStorage.getItem('lab-welcome-seen')==='1';}catch{}
  if((!seen||param('benvenuto')==='1')&&!initial&&!param('contatto'))greet();
  let time=performance.now();
  function frame(now){
    const elapsed=(now-time)/1000,dt=T.MathUtils.clamp(elapsed,.001,.25);time=now;
    if(!sheet.open && !document.hidden){
      if(intro!=='off')animateWelcome(now);
      else if(!busy){
        const steps=Math.ceil(dt/.034);
        for(let i=0;i<steps&&!busy&&!sheet.open;i++)advance(dt/steps);
      }
      clock+=dt;w.skyMat.uniforms.time.value=reduced?0:clock;
      positionBubble(now);renderer.render(scene,camera);drawRadar();
      slowFrames=elapsed>.075?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>24 && pixelRatio>1){pixelRatio=Math.max(1,pixelRatio*.85);renderer.setPixelRatio(pixelRatio);slowFrames=0;}
    }else resetInput();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
$('#studio-offer').href=whatsappFor('studio interattivo');
$('#bubble-offer a').href=whatsappFor('studio interattivo');
try{startLab();}catch(err){
  console.warn('Avvio della vista 3D',err);
  $('#lab').classList.remove('booting','welcoming');$('#welcome').hidden=true;
  document.querySelector('#world').style.background='linear-gradient(90deg,#051316d9,#05131622),url(media/immagini/studio.webp) center / cover';
  $('#subtitle').hidden=false;$('#subtitle').textContent='Siti da 99 € · App e automazioni su misura · Corsi da 300 €. Apri il menù per esplorare i servizi.';
  if(ITEMS[param('item')])openItem(param('item'));
  else if(param('contatto'))contact(param('contatto'));
  else if(param('tour')==='1')openItem('servizi');
  $('#map').textContent='Menù';$('#lab').classList.add('static-view');
  $('#stick').style.display='none';$('.hint').style.display='none';navigate=null;
}

