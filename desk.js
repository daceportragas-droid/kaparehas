// The desk: a DVD of the two of them, a small player, and things from their own photos.
import * as T from './vendor/three.module.min.js';

export function makeDesk({gl,gift,pic,baked,velvet,skyFrag,calm}){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,60);scene.add(cam);
  const C=c=>new T.Color(c),clamp=k=>Math.min(Math.max(k,0),1),mix=(a,b,k)=>a+(b-a)*k,smooth=k=>{k=clamp(k);return k*k*(3-2*k)},soft=(a,b,k,dt)=>calm?b:b+(a-b)*Math.exp(-k*dt);
  const day=()=>Date.now()>=Date.parse('2027-01-01T00:00:00+08:00');
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;

  // Reflections
  {const e=new T.Scene();e.background=C('#9cc9e6');const p=(c,x,y,z,s)=>{const m=new T.Mesh(new T.SphereGeometry(s,16,12),new T.MeshBasicMaterial({color:C(c).multiplyScalar(3)}));m.position.set(x,y,z);e.add(m)};p('#fff1c0',-4,6,5,2);p('#ffffff',5,5,3,1.4);p('#ffd84a',0,3,-7,2);const g=new T.PMREMGenerator(gl);scene.environment=g.fromScene(e,.03).texture;scene.environmentIntensity=.45}

  const hemi=new T.HemisphereLight('#fff7e0','#c9a35a',1.25),key=new T.DirectionalLight('#ffe7b0',2.6);key.position.set(-4,8.5,5.5);key.target.position.set(0,0,0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,far:22});key.shadow.bias=-.0006;key.shadow.normalBias=.03;key.shadow.radius=5;scene.add(hemi,key,key.target);
  const fill=new T.PointLight('#fff4d8',0,9,1.2);fill.position.set(.6,1.4,-1.5);cam.add(fill);

  const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.6,...o});
  const add=(p,geo,m,x=0,y=0,z=0,o={})=>{const e=new T.Mesh(geo,m);e.position.set(x,y,z);if(o.r)e.rotation.set(...o.r);e.castShadow=o.cast!==false;e.receiveShadow=true;p.add(e);return e};
  const round=(w,h,r)=>{const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s};
  // A box with soft edges: w across, h thick (up), d deep
  const slab=(w,h,d,r=.12,b=.03)=>{const g=new T.ExtrudeGeometry(round(w-b*2,d-b*2,r),{depth:h-b*2,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:10});g.rotateX(-Math.PI/2);g.translate(0,b,0);return g};
  const art=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.userData={x,c};return t};
  const imgs={},img=n=>imgs[n]??=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.src=pic(typeof n==='number'?`photos/${String(n).padStart(2,'0')}.jpg`:n)});
  const cover=(x,i,X,Y,W,H,fy=.4,zoom=1)=>{const iw=i.videoWidth||i.width,ih=i.videoHeight||i.height,s=Math.max(W/iw,H/ih)*zoom,w=W/s,h=H/s;x.drawImage(i,(iw-w)/2,(ih-h)*fy,w,h,X,Y,W,H)};
  const show='"Yeseva One",Georgia,serif';
  const daisy=(x,cx,cy,r,c,m)=>{x.fillStyle=c;for(let i=0;i<9;i++){x.save();x.translate(cx,cy);x.rotate(i/9*Math.PI*2);x.beginPath();x.ellipse(0,-r*.6,r*.24,r*.42,0,0,7);x.fill();x.restore()}x.fillStyle=m;x.beginPath();x.arc(cx,cy,r*.27,0,7);x.fill()};

  /* ---------- Room ---------- */
  const cloth=art(512,512,(x)=>{x.fillStyle='#fff6d6';x.fillRect(0,0,512,512);for(let i=0;i<4;i++){x.fillStyle='#ffd84a66';x.fillRect(i*128,0,64,512);x.fillRect(0,i*128,512,64)}});
  cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(8,5.4);
  const table=add(scene,new T.PlaneGeometry(20,13.5),mat('#ffffff',{map:cloth,roughness:.9}),0,0,1.6,{r:[-Math.PI/2,0,0],cast:false});
  const wall=add(scene,new T.PlaneGeometry(30,16),mat('#8ec9ee',{roughness:.95}),0,5,-4.3,{cast:false});
  const paperM=mat('#fffdf0');
  const glass=new T.Mesh(new T.PlaneGeometry(5.4,4.2),new T.ShaderMaterial({uniforms:null,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyFrag}));
  glass.position.set(0,3.55,-4.25);scene.add(glass);
  for(const[w,h,x,y]of[[5.8,.22,0,5.7],[5.8,.22,0,1.42],[.22,4.4,-2.8,3.55],[.22,4.4,2.8,3.55],[.12,4.2,0,3.55],[5.4,.12,0,3.7]])add(scene,new T.BoxGeometry(w,h,.18),paperM,x,y,-4.18);
  add(scene,slab(6.3,.14,.6,.08),paperM,0,1.24,-4);
  for(const s of[-1,1]){const g=new T.PlaneGeometry(1.7,5.4,50,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*17)*.09+.1);g.computeVertexNormals();add(scene,g,mat('#ffe27a',{side:T.DoubleSide,roughness:.9}),s*3.1,3.7,-4)}
  // String lights
  const bulbs=[],wire=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>new T.Vector3((i-6)*1.1,5.15+(i%2?-.32:.1),-3.7)));
  add(scene,new T.TubeGeometry(wire,120,.014,5),mat('#0b2c47'),0,0,0,{cast:false});
  for(let i=0;i<26;i++){const p=wire.getPoint((i+.5)/26),b=new T.Mesh(new T.SphereGeometry(.07,12,10),new T.MeshBasicMaterial({color:'#ffd84a'}));b.position.copy(p).y-=.1;scene.add(b);bulbs.push(b)}
  // Parol in the window
  const parol=new T.Group();{
    const v=[],c=[],o=[0,0,.26],pt=(i,r)=>{const a=Math.PI/2+i*Math.PI/5;return[Math.cos(a)*r,Math.sin(a)*r,0]},A=C('#ffd84a'),B=C('#7cc7f5');
    for(const z of[1,-1])for(let i=0;i<10;i++){const a=pt(i,i%2?.27:.66),b=pt(i+1,i%2?.66:.27),f=[o[0],o[1],o[2]*z];v.push(...f,...(z>0?[...a,...b]:[...b,...a]));for(let k=0;k<3;k++){const q=i%2?A:B;c.push(q.r,q.g,q.b)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
    parol.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,emissive:'#ffffff',emissiveIntensity:.22,flatShading:true,roughness:.4})));
    add(parol,new T.TorusGeometry(.74,.025,8,48),mat('#ffd84a',{emissive:'#ffb800',emissiveIntensity:.4}));
    for(const s of[-1,1])for(let i=0;i<5;i++)add(parol,new T.CylinderGeometry(.012,.012,.5,5),mat(i%2?'#ffd84a':'#8fd0f4'),s*.42+(i-2)*.03,-.86,0);
    add(parol,new T.CylinderGeometry(.008,.008,1.2,5),mat('#0b2c47'),0,1.32,0);parol.position.set(-1.25,3.55,-3.5);scene.add(parol)}

  const go=(g,name,lx=0,ly=0,lz=0)=>{g.userData.go=name;g.userData.pin=new T.Vector3(lx,ly,lz);scene.add(g);return g};

  /* ---------- Player ---------- */
  const blue=mat('#7fc6f2',{roughness:.35}),pale=mat('#c9e8fa',{roughness:.4}),yel=mat('#ffd84a',{roughness:.4}),navy=mat('#0b2c47',{roughness:.5});
  const player=go(new T.Group(),'watch',0,.12,.9);player.position.set(0,0,-1.95);
  add(player,slab(2.5,.3,1.65,.2,.06),blue);add(player,slab(2.3,.03,1.45,.16,.01),pale,0,.29,0);
  const well=new T.Vector3(-.28,.335,.03);
  add(player,new T.CylinderGeometry(.66,.66,.012,56),navy,well.x,.322,well.z);
  add(player,new T.CylinderGeometry(.09,.09,.06,24),yel,well.x,.35,well.z);
  for(let i=0;i<9;i++)add(player,new T.CylinderGeometry(.062,.068,.05,20),i===4?yel:mat('#fffdf0'),.66+(i%3)*.17,.345,-.22+Math.floor(i/3)*.18);
  add(player,slab(.5,.05,.13,.06,.02),yel,.83,.32,.42);
  const door=new T.Group();door.position.set(well.x,.36,well.z-.68);const dm=new T.MeshPhysicalMaterial({color:'#dff3ff',transparent:true,opacity:.28,roughness:.05,depthWrite:false});add(door,new T.CylinderGeometry(.68,.68,.03,56),dm,0,0,.68,{cast:false});player.add(door);
  const lid=new T.Group();lid.position.set(0,.3,-.74);lid.rotation.x=-.24;player.add(lid);
  {const g=slab(2.5,.15,1.86,.2,.05);g.rotateX(Math.PI/2);add(lid,g,blue,0,.96,-.13);add(lid,new T.ShapeGeometry(round(2.04,1.56,.08)),navy,0,.98,.026,{cast:false});
   const dot=new T.CylinderGeometry(.018,.018,.01,8);dot.rotateX(Math.PI/2);for(const s of[-1,1])for(let i=0;i<6;i++)add(lid,dot,navy,s*1.13,.7+i*.08,.03,{cast:false})}
  const SW=1.92,SH=1.44,tv=art(800,600,x=>{x.fillStyle='#061730';x.fillRect(0,0,800,600)});tv.generateMipmaps=false;tv.minFilter=T.LinearFilter;
  const screen=add(lid,new T.PlaneGeometry(SW,SH),new T.MeshBasicMaterial({map:tv}),0,.98,.034,{cast:false});
  const glow=new T.PointLight('#a9dcf7',0,4.5);glow.position.set(0,1.2,.9);player.add(glow);

  // Slides on the player
  let on=0,slide=-1,since=0,tick=0,A=null,B=null;
  const card=x=>{const g=x.createLinearGradient(0,0,0,600);g.addColorStop(0,'#113760');g.addColorStop(.6,'#5fb4ea');g.addColorStop(1,'#ffd84a');x.fillStyle=g;x.fillRect(0,0,800,600);x.fillStyle='#fffbe6';x.textAlign='center';x.font=`76px ${show}`;x.fillText('Kaparehas',400,235);x.fillText('Kong Ngiti',400,318);x.font='600 40px "Cormorant Garamond",Georgia,serif';x.fillText('Where the grass is green',400,400);x.fillText('and glows yellow',400,444)};
  const wrap=(x,s,w)=>{const o=[];let l='';for(const k of s.split(' ')){if(x.measureText(l+k).width>w&&l){o.push(l.trim());l=''}l+=k+' '}o.push(l.trim());return o};
  const paint=(x,s,a,q)=>{
    x.globalAlpha=a;if(!s||!s.i)card(x);else{
      const i=s.i;cover(x,i,0,0,800,600,.35,1.25);x.fillStyle='#061730a8';x.fillRect(0,0,800,600);
      const iw=i.videoWidth||i.width,ih=i.videoHeight||i.height,h=600*(1+q*.05),w=Math.min(h*iw/ih,800*(1+q*.05)),hh=w*ih/iw;x.drawImage(i,400-w/2,300-hh/2,w,hh);
      const g=x.createLinearGradient(0,400,0,600);g.addColorStop(0,'#06173000');g.addColorStop(1,'#061730e6');x.fillStyle=g;x.fillRect(0,400,800,200);
      x.fillStyle='#fffbe6';x.textAlign='center';x.font='600 42px "Cormorant Garamond",Georgia,serif';const L=wrap(x,s.t,700);L.forEach((l,k)=>x.fillText(l,400,566-(L.length-1-k)*44));
    }x.globalAlpha=1};
  const vid=document.createElement('video');vid.muted=vid.playsInline=vid.loop=true;vid.setAttribute('playsinline','');vid.setAttribute('muted','');vid.preload='auto';gift.asset('sayaw.mp4','video/mp4').then(u=>{vid.src=u;vid.load()});vid.style.cssText='position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0';document.body.append(vid);
  const L=gift.slides;
  const nextSlide=()=>{
    slide=(slide+1)%L.length;A=B;since=0;const l=L[slide];
    if(A&&A.i===vid&&!l.video)A={...A};
    if(l.card){B={i:null};return}
    if(l.video){B={i:vid,t:l.t,wait:true,long:15};vid.currentTime=0;vid.play().then(()=>{B.wait=false}).catch(()=>nextSlide());return}
    const s={t:l.t,i:null,wait:true};img(l.src).then(i=>{s.i=i;s.wait=false});B=s;const f=L[(slide+1)%L.length];if(f.src)img(f.src)};
  const play=dt=>{
    if(on<.5)return;tick+=dt;since+=dt;if(slide<0)nextSlide();
    if(since>(B?.long||3.6)){if(B?.wait){if(since>9)nextSlide()}else nextSlide()}
    if(tick<.05)return;tick=0;if(B?.wait)return void(since=Math.min(since,8.9));
    if(B&&!B.go){B.go=true;since=0}
    const x=tv.userData.x;paint(x,A||{i:null},1,1);paint(x,B,clamp(since/.7),B.long?0:clamp(since/3.6));tv.needsUpdate=true;if(since>1&&B.i!==vid&&!vid.paused)vid.pause()};

  /* ---------- DVD case, held in front of the camera ---------- */
  const box=new T.Group(),CW=1.4,CH=1.96;box.visible=false;cam.add(box);
  const dim=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:'#061730',transparent:true,opacity:0,depthWrite:false}));dim.renderOrder=-1;cam.add(dim);
  const plate=(w,h,d)=>{const g=slab(w,d,h,.06,.02);g.rotateX(Math.PI/2);return g};
  add(box,plate(CW,CH,.09),mat('#5fb4ea',{roughness:.35}),0,0,-.1);add(box,new T.ShapeGeometry(round(CW-.1,CH-.1,.05)),mat('#d9effb'),0,0,.0,{cast:false});
  add(box,new T.CylinderGeometry(.09,.09,.06,24),yel,0,0,.03,{r:[Math.PI/2,0,0]});
  const frontArt=art(700,980,x=>{x.fillStyle='#8fd0f4';x.fillRect(0,0,700,980)});
  img(5).then(i=>{const x=frontArt.userData.x,g=x.createLinearGradient(0,0,0,980);g.addColorStop(0,'#5fb4ea');g.addColorStop(.7,'#c4e7f9');g.addColorStop(1,'#ffd84a');x.fillStyle=g;x.fillRect(0,0,700,980);
    x.fillStyle='#0b2c47';x.textAlign='center';x.font=`92px ${show}`;x.fillText('Kaparehas',350,118);x.fillText('Kong Ngiti',350,212);
    x.save();x.beginPath();x.roundRect?x.roundRect(60,256,580,600,34):x.rect(60,256,580,600);x.clip();cover(x,i,60,256,580,600,.5);x.restore();
    daisy(x,76,850,86,'#ffffff','#f2ad12');daisy(x,630,846,96,'#ffd84a','#e8971a');daisy(x,560,900,58,'#5fb4ea','#ffd84a');daisy(x,150,906,52,'#5fb4ea','#ffd84a');
    x.fillStyle='#0b2c47';x.font='600 42px "Cormorant Garamond",Georgia,serif';x.fillText('Para kay Dianna, mula kay Andi',350,934);frontArt.needsUpdate=true});
  const flap=new T.Group();flap.position.set(-CW/2,0,.02);box.add(flap);
  add(flap,plate(CW,CH,.05),mat('#5fb4ea',{roughness:.35}),CW/2,0,.02);
  add(flap,new T.PlaneGeometry(CW-.04,CH-.04),new T.MeshPhysicalMaterial({map:frontArt,roughness:.25,clearcoat:1,clearcoatRoughness:.12}),CW/2,0,.075,{cast:false});
  const inside=art(700,980,x=>{x.fillStyle='#fffbe6';x.fillRect(0,0,700,980)});
  img(8).then(i=>{const x=inside.userData.x;cover(x,i,40,40,620,900,.5);inside.needsUpdate=true});
  add(flap,new T.PlaneGeometry(CW-.06,CH-.06),mat('#ffffff',{map:inside}),CW/2,0,-.0,{r:[0,Math.PI,0],cast:false});
  // The disc
  const label=art(700,700,x=>{x.fillStyle='#ffd84a';x.fillRect(0,0,700,700)});
  img(18).then(i=>{const x=label.userData.x;cover(x,i,0,0,700,700,.42,1);x.strokeStyle='#ffd84a';x.lineWidth=26;x.beginPath();x.arc(350,350,337,0,7);x.stroke();x.strokeStyle='#8fd0f4';x.lineWidth=20;x.beginPath();x.arc(350,350,92,0,7);x.stroke();label.needsUpdate=true});
  const disc=new T.Group(),DR=.6;{const g=new T.RingGeometry(DR*.13,DR,72,1);disc.add(new T.Mesh(g,new T.MeshPhysicalMaterial({map:label,roughness:.3,clearcoat:1,iridescence:.5,side:T.FrontSide})));
    const b=new T.Mesh(g,new T.MeshPhysicalMaterial({color:'#eef6ff',metalness:.9,roughness:.15,iridescence:1,side:T.BackSide}));b.position.z=-.008;disc.add(b);disc.children[0].castShadow=true}
  scene.add(disc);
  let openK=0,ins=0,from=null;

  /* ---------- Things to open ---------- */
  // Notebook with the poem
  const book=go(new T.Group(),'tula',0,.1,.86);book.position.set(-1.14,0,.72);book.rotation.y=.16;
  add(book,slab(1.16,.04,1.5,.06,.012),mat('#4fa3dd'));add(book,slab(1.08,.16,1.42,.04,.01),paperM,.02,.035,0);
  const bookArt=art(580,750,x=>{x.fillStyle='#6fbcef';x.fillRect(0,0,580,750);x.strokeStyle='#fffbe6';x.lineWidth=6;x.strokeRect(34,34,512,682);x.fillStyle='#fffbe6';x.textAlign='center';x.font=`74px ${show}`;x.fillText('Kaparehas',290,170);x.fillText('Kong Ngiti',290,250);x.font='600 40px "Cormorant Garamond",Georgia,serif';x.fillText('tula ni Andi',290,662);daisy(x,235,440,120,'#ffd84a','#e8971a');daisy(x,365,500,84,'#ffffff','#f2ad12')});
  const hinge=new T.Group();hinge.position.set(-.58,.2,0);book.add(hinge);add(hinge,slab(1.16,.04,1.5,.06,.012),mat('#4fa3dd'),.58,0,0);add(hinge,new T.PlaneGeometry(1.12,1.46),mat('#ffffff',{map:bookArt,roughness:.55}),.58,.043,0,{r:[-Math.PI/2,0,0],cast:false});
  add(book,new T.BoxGeometry(.07,.012,.5),yel,.3,.12,.86);
  const page=art(560,720,x=>{x.fillStyle='#fffbe6';x.fillRect(0,0,560,720);x.fillStyle='#0b2c47';x.font='600 34px "Cormorant Garamond",Georgia,serif';['Mahirap itong ipaliwanag','sa dati kong sarili.','Tiyak na itatanong niya:','Totoo ba? Naniwala ka ulit?','Sumugal ka ulit?','','Oo, sasabihin ko.','At pirmi na.'].forEach((l,i)=>x.fillText(l,60,120+i*58))});
  add(book,new T.PlaneGeometry(1.04,1.38),mat('#ffffff',{map:page}),.02,.198,0,{r:[-Math.PI/2,0,0],cast:false});
  // The letter
  const env=go(new T.Group(),'liham',0,.05,.42);env.position.set(0,0,-.12);env.rotation.y=-.1;
  add(env,slab(.76,.03,.54,.03,.006),mat('#ffd84a'));{const g=new T.ShapeGeometry(new T.Shape([[-.36,.26],[.36,.26],[0,-.04]].map(p=>new T.Vector2(...p))));g.rotateX(-Math.PI/2);add(env,g,mat('#ffe688'),0,.033,0,{cast:false})}
  add(env,new T.CylinderGeometry(.075,.08,.025,28),mat('#5fb4ea',{roughness:.3}),0,.045,.02);
  const sheet=add(env,slab(.66,.008,.46,.02,.002),paperM,0,.012,0);
  // Photos on the table
  const pile=go(new T.Group(),'litrato',.05,.05,.86);pile.position.set(1.14,0,.72);
  const lay=(n,w,h,x,z,r,y,b=.05,foot=.05)=>{const g=new T.Group();add(g,slab(w+b*2,.012,h+b+foot,.03,.003),paperM,0,0,(foot-b)/2);const p=add(g,new T.PlaneGeometry(w,h),mat('#ffffff'),0,.014,0,{r:[-Math.PI/2,0,0],cast:false});img(n).then(i=>{p.material.map=art(Math.round(500*w/Math.max(w,h)),Math.round(500*h/Math.max(w,h)),(c,W,H)=>cover(c,i,0,0,W,H,.4));p.material.needsUpdate=true});g.position.set(x,y,z);g.rotation.y=r;pile.add(g);return g};
  lay(9,.72,.8,.2,-.38,-.3,.0,.05,.2);lay(12,.72,.8,-.28,.02,.22,.02,.05,.2);lay(14,.42,1.24,.36,.12,-.12,.04,.012,.012);lay(15,.72,.8,-.12,.3,-.08,.06,.05,.2);
  const wallPic=(n,x,y,r)=>{const g=lay(n,.62,.8,0,0,0,0,.05,.18);scene.add(g);g.position.set(x,y,-4.24);g.rotation.set(Math.PI/2,r,0,'XYZ');add(g,new T.SphereGeometry(.05,12,10),yel,0,.05,-.44)};
  [['photos/d06.jpg',-4.7,3.7,.08],['photos/d03.jpg',4.7,3.8,-.07],['photos/d08.jpg',-5.8,4,-.06],['photos/d09.jpg',5.8,3.6,.07],['photos/d01.jpg',-4.85,2.45,-.05],['photos/d10.jpg',4.85,2.5,.06]].forEach(a=>wallPic(...a));
  // Framed photo
  const frame=go(new T.Group(),'landas',.25,.05,.3);frame.position.set(1.74,0,-2.4);frame.rotation.y=-.3;
  {const f=new T.Group();f.rotation.x=-.16;frame.add(f);add(f,plate(1.14,1.42,.1),yel,0,.72,0);const p=add(f,new T.PlaneGeometry(.92,1.18),mat('#ffffff',{roughness:.3}),0,.72,.106,{cast:false});img(10).then(i=>{p.material.map=art(552,708,(c,W,H)=>cover(c,i,0,0,W,H,.5));p.material.needsUpdate=true});add(f,new T.BoxGeometry(.3,.9,.04),navy,0,.45,-.3,{r:[.4,0,0]})}
  // Jar of fireflies
  const jar=go(new T.Group(),'ngiti',0,.05,.42);jar.position.set(0,0,2.1);jar.scale.setScalar(.92);
  const gm=new T.MeshPhysicalMaterial({color:'#d9f1ff',transparent:true,opacity:.24,roughness:.04,clearcoat:1,side:T.DoubleSide,depthWrite:false});
  add(jar,new T.LatheGeometry([[0,0],[.34,0],[.38,.06],[.38,.62],[.3,.74],[.28,.82]].map(p=>new T.Vector2(...p)),40),gm,0,.01,0,{cast:false});
  const cap=add(jar,new T.CylinderGeometry(.31,.31,.13,40),yel,0,.89,0);add(jar,new T.TorusGeometry(.3,.018,8,40),blue,0,.78,0,{r:[Math.PI/2,0,0]});
  const bugs=Array.from({length:15},()=>{const m=new T.Mesh(new T.SphereGeometry(.026,10,8),new T.MeshBasicMaterial({color:'#ffe27a'}));jar.add(m);return m}),jl=new T.PointLight('#ffc93a',2.4,3.4);jl.position.set(0,.45,0);jar.add(jl);

  /* ---------- Keepsakes ---------- */
  // Their bouquet: light blue paper, blue lily, white daisy
  const bq=new T.Group();bq.position.set(-1.75,0,-2.4);bq.rotation.z=.06;scene.add(bq);
  for(let i=0;i<7;i++){const g=new T.CylinderGeometry(.62,.14,1.25,10,3,true,i*.9,1.5),p=g.attributes.position;for(let k=0;k<p.count;k++)if(p.getY(k)>.5)p.setY(k,p.getY(k)+Math.sin(p.getX(k)*9+i)*.09);g.computeVertexNormals();add(bq,g,mat(i%2?'#a9dcf7':'#8fd0f4',{side:T.DoubleSide,roughness:.45}),0,.63,0)}
  [['lily',0,1.42,.2,.52],['daisy',-.3,1.5,.02,.34],['forget',.34,1.52,.02,.32],['sun',-.05,1.72,-.2,.4],['forget',-.38,1.28,.3,.26],['daisy',.36,1.24,.3,.28]].forEach(([k,x,y,z,r])=>{const m=add(bq,baked(k),velvet,x,y,z);m.scale.setScalar(r);m.rotation.set(-.55,x*.9,x)});
  add(bq,new T.TorusGeometry(.24,.05,8,30),mat('#e8f7ff',{roughness:.2}),0,.42,0,{r:[Math.PI/2,0,0]});
  // Two ice cream cones
  const waffle=art(128,128,x=>{x.fillStyle='#e2a65a';x.fillRect(0,0,128,128);x.strokeStyle='#b97a34';x.lineWidth=5;for(let i=-4;i<9;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+128,128);x.moveTo(i*24+128,0);x.lineTo(i*24,128);x.stroke()}});
  const cones=new T.Group();cones.position.set(-1.35,0,2.6);cones.rotation.y=.3;scene.add(cones);add(cones,slab(.86,.3,.42,.1,.04),paperM);
  for(const s of[-1,1]){add(cones,new T.ConeGeometry(.15,.58,28),mat('#ffffff',{map:waffle}),s*.2,.42,0,{r:[Math.PI,0,s*.12]});add(cones,new T.SphereGeometry(.17,28,20),mat(s>0?'#ffd84a':'#8fd0f4',{roughness:.8}),s*.215,.76,0);add(cones,new T.SphereGeometry(.12,24,16),mat('#fff6cf',{roughness:.8}),s*.22,.93,0)}
  // Fries in a paper bag
  const fries=new T.Group();fries.position.set(1.42,0,2.6);fries.rotation.y=-.35;scene.add(fries);
  {const g=new T.CylinderGeometry(.34,.25,.62,4,1,true);g.rotateY(Math.PI/4);add(fries,g,mat('#fffdf0',{side:T.DoubleSide,flatShading:true}),0,.31,0);for(let i=0;i<20;i++)add(fries,new T.BoxGeometry(.055,.62,.055),mat(i%3?'#ffcf45':'#ffbf2e'),(i%5-2)*.085,.52+Math.sin(i*7)*.09,(Math.floor(i/5)-1.5)*.085,{r:[Math.sin(i*3)*.16,i,Math.cos(i*5)*.18]})}
  // Medal
  const medal=new T.Group();medal.position.set(1.95,.02,-.75);medal.rotation.y=.5;scene.add(medal);add(medal,new T.CylinderGeometry(.2,.2,.04,40),mat('#f0b429',{metalness:.7,roughness:.3}),0,.02,.0);for(const s of[-1,1]){add(medal,new T.BoxGeometry(.07,.01,.8),yel,s*.13,.012,-.46,{r:[0,s*.28,0]});add(medal,new T.BoxGeometry(.03,.012,.8),paperM,s*.13,.014,-.46,{r:[0,s*.28,0]})}
  // Year block: turns to 2027 at midnight
  const yearArt=art(512,256,()=>{});let yr='';const year=new T.Group();year.position.set(-1.72,0,-.95);year.rotation.y=.42;scene.add(year);add(year,slab(.74,.42,.24,.05,.03),mat('#fffbe6'));add(year,new T.PlaneGeometry(.66,.33),mat('#ffffff',{map:yearArt}),0,.21,.122,{cast:false});
  // Books and flowers at the sides, for wide screens
  [['#ffd84a',1.6],['#5fb4ea',1.75],['#fffbe6',1.5],['#0f5c94',1.68],['#ffe27a',1.58],['#8fd0f4',1.72]].forEach(([c,h],i)=>{for(const s of[-1,1])add(scene,new T.BoxGeometry(.3,h,1.1),mat(c),s*(3.4+i*.32),h/2,-2.9)});
  for(const s of[-1,1]){const v=new T.Group();v.position.set(s*3.7,0,.4);scene.add(v);add(v,new T.LatheGeometry([[0,0],[.3,0],[.42,.3],[.36,.6],[.2,.85],[.26,1]].map(p=>new T.Vector2(...p)).reduce((c,p)=>(c.points.push(p),c),new T.SplineCurve()).getPoints(40),48),mat(s>0?'#5fb4ea':'#ffd84a',{roughness:.3,side:T.DoubleSide}));for(let i=0;i<6;i++){const a=i*1.05,k=['sun','daisy','lily','forget'][i%4],x=Math.cos(a)*.5,z=Math.sin(a)*.4,m=add(v,baked(k),velvet,x,1.65+(i%3)*.22,z);m.scale.setScalar(.42);m.rotation.set(-.35+z*.4,x*.9,0);add(v,new T.CylinderGeometry(.02,.02,1.2,6),mat('#4f9a4f'),x*.5,1.15,z*.5-.05,{r:[z*.4,0,-x*.5]})}}
  // Petals on the cloth
  {const g=new T.CircleGeometry(.09,12);g.scale(1,.62,1);for(let i=0;i<38;i++){const m=add(scene,g,mat(['#8fd0f4','#ffd84a','#ffffff'][i%3],{side:T.DoubleSide}),Math.sin(i*12.9)*3.1,.012+(i%4)*.002,Math.cos(i*7.7)*2.6+.9,{r:[-Math.PI/2+.1,0,i],cast:false});if(Math.abs(m.position.x)<1.3&&m.position.z<-.2)m.position.x=1.9}}

  /* ---------- Camera and every frame ---------- */
  const eye=new T.Vector3(0,8,10),aim=new T.Vector3(0,.7,0),wantE=new T.Vector3(),wantA=new T.Vector3(),q=new T.Vector3(),q2=new T.Vector3(),Qa=new T.Quaternion(),Qb=new T.Quaternion();
  const items={tula:book,liham:env,litrato:pile,landas:frame,ngiti:jar,watch:player};
  const nearScreen=(k=1)=>{screen.getWorldPosition(q);screen.getWorldDirection(q2);const d=Math.max(SW/(.6306*cam.aspect*.9),SH/(.6306*.62))*k;wantA.copy(q);wantE.copy(q).addScaledVector(q2,d);if(cam.aspect<1){wantA.y-=.1;wantE.y-=.0}};
  const api={scene,cam,screen,items,
    size:a=>{cam.aspect=a;cam.updateProjectionMatrix()},
    reset(){openK=0;ins=0;from=null;on=0;slide=-1;A=B=null;gift.caseOpen=gift.insert=false},
    playing(){on=1;ins=1;gift.insert=true},
    update(dt,t,view,look,skyU){
      glass.material.uniforms=skyU;
      const d=day();hemi.intensity=d?1.35:.62;key.intensity=d?2:1.45;fill.intensity=soft(fill.intensity,view==='dvd'?7:0,3,dt);key.color.set(d?'#fff3d2':'#ffd99a');scene.environmentIntensity=d?.45:.3;wall.material.color.set(d?'#9fd5f5':'#5d9fce');
      bulbs.forEach((b,i)=>b.material.color.set('#ffd84a').multiplyScalar(d?1:.75+.35*Math.sin(t*1.8+i*1.9)));
      parol.rotation.y=Math.sin(t*.5)*.6;
      const y=d?'2027':'2026';if(y!==yr&&document.fonts.check(`40px "Yeseva One"`)){yr=y;const x=yearArt.userData.x;x.fillStyle='#fffbe6';x.fillRect(0,0,512,256);x.fillStyle='#0b2c47';x.textAlign='center';x.font=`176px ${show}`;x.fillText(y,256,190);yearArt.needsUpdate=true}
      // Where the camera wants to be
      const tall=cam.aspect<1;let sp=2.4;
      wantE.set(0,tall?7.5:5.2,tall?10.9:9.8);wantA.set(0,tall?.95:1.15,tall?-.15:-.75);
      if(view==='watch')nearScreen();
      else if(view==='dvd'&&ins>.72)nearScreen(1.5),sp=1.7;
      else if(gift.focus&&items[gift.focus]){items[gift.focus].getWorldPosition(wantA);wantA.y+=.35;wantE.copy(wantA).add(q.set(0,2.7,3));sp=3.4}
      wantE.x+=look.x*.45;wantE.y-=look.y*.25;
      eye.lerp(wantE,calm?1:1-Math.exp(-sp*dt));aim.lerp(wantA,calm?1:1-Math.exp(-sp*dt));cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld();

      // Case
      const inCase=view==='dvd'&&ins<.3;box.visible=view==='dvd'&&ins<.55;
      openK=soft(openK,gift.caseOpen?1:0,2.2,dt);
      const dist=Math.max(CW/(.6306*cam.aspect*.64),CH/(.6306*.56));
      box.position.set(openK*(tall?.12:.55)*1,.32-smooth(ins*2.4)*5,-dist);box.rotation.set(-look.y*.12+Math.sin(t*.9)*.03,look.x*.3+Math.sin(t*.7)*.12*(1-openK*.6),Math.sin(t*.6)*.02);
      flap.rotation.y=-smooth(openK)*2.55;dim.position.z=-dist-1.2;dim.material.opacity=view==='dvd'?.42*(1-smooth(ins*1.6)):0;dim.visible=dim.material.opacity>.01;
      box.updateMatrixWorld(true);
      // Disc: in the case, then across to the player
      if(gift.insert)ins=calm?1:Math.min(ins+dt/3.4,1);
      disc.visible=view==='dvd'||on>0||ins>0;
      player.updateMatrixWorld();
      if(ins<=0){q.set(0,0,.05+openK*.05);box.localToWorld(q);disc.position.copy(q);box.getWorldQuaternion(disc.quaternion);Qa.setFromAxisAngle(q2.set(0,0,1),Math.sin(t*.8)*.16);disc.quaternion.multiply(Qa);disc.scale.setScalar(1);disc.visible=view==='dvd'&&openK>.02;from=null}
      else{
        if(!from)from={p:disc.position.clone(),q:disc.quaternion.clone()};
        const k=smooth(clamp((ins-.02)/.55));q.copy(well).applyMatrix4(player.matrixWorld);disc.position.lerpVectors(from.p,q,k);disc.position.y+=Math.sin(k*Math.PI)*1.1;
        Qb.setFromAxisAngle(q2.set(1,0,0),-Math.PI/2);Qa.setFromAxisAngle(q2.set(0,0,1),-(k<1?k*6:6+t*7*on));Qb.multiply(Qa);disc.quaternion.slerpQuaternions(from.q,Qb,k);
      }
      door.rotation.x=-1.25*(1-smooth((ins-.58)/.14))*(ins>0||view==='dvd'?1:0);
      if(ins>.74)on=soft(on,1,3,dt);glow.intensity=on*(d?1.2:3);
      play(dt);
      sheet.position.z=soft(sheet.position.z,gift.focus==='liham'?-.42:0,3,dt);
      hinge.rotation.z=soft(hinge.rotation.z,gift.focus==='tula'?2.75:0,3.4,dt);cap.position.y=soft(cap.position.y,gift.focus==='ngiti'?1.7:.89,3,dt);
      bugs.forEach((b,i)=>{const a=t*(.6+i*.05)+i*2.1,up=gift.focus==='ngiti'?clamp((cap.position.y-.9)*1.2)*(.5+i%4*.35):0;b.position.set(Math.sin(a)*.22,.38+Math.sin(a*1.7)*.24+up,Math.cos(a*1.3)*.22);b.scale.setScalar(.7+.6*Math.abs(Math.sin(t*2+i)))});jl.intensity=(d?.6:1.5)+.3*Math.sin(t*2.2);
    }};
  return api;
}
