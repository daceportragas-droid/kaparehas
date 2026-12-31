// The 3D garden behind the page: sky, grass, fireflies, flowers, photos.
// It follows the page's own layout, so a phone without WebGL still gets the flat version.
import * as T from './vendor/three.module.min.js';
import {makeDesk} from './desk.js';
const pic=s=>window.PICS?.[s]||s;  // photos are packed inside the page in the one-file version

const $=s=>document.querySelector(s),gift=window.gift;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=new T.WebGLRenderer({canvas:$('#world'),antialias:true});
gl.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,80);cam.position.z=12;
const C=c=>new T.Color(c),rnd=(a,b)=>a+Math.random()*(b-a),mix=(a,b,k)=>a+(b-a)*k,clamp=k=>Math.min(Math.max(k,0),1);
const soft=(a,b,k,dt)=>calm?b:b+(a-b)*Math.exp(-k*dt);
let W=1,H=2*12*Math.tan(17.5*Math.PI/180);

/* ---------- Sky: his blue above, her yellow at the horizon ---------- */
const preset=(a,b,c,sunY,sun,star,hill,g0,g1,lum,fly,cloud)=>({a:C(a),b:C(b),c:C(c),hill:C(hill),g0:C(g0),g1:C(g1),sunY,sun,star,lum,fly,cloud});
const skies={
  dawn:preset('#5fb4ea','#b9e3f8','#ffe27a',.36,1,0,'#8fc6c9','#2c7a4b','#d3e46b',1,.75,.5),
  day:preset('#86cdf3','#d3eefb','#fff0ae',.2,.55,0,'#a5d3cf','#3b8a55','#dbe974',1,.5,.7),
  dusk:preset('#0f3560','#2a6ea9','#7fc0e6',.1,0,.55,'#1f5a80','#0f3f46','#5f9e63',.75,1,.25),
  night:preset('#061730','#113760','#2b6796',.1,0,1,'#0f3a5c','#082a35','#2f7466',.62,1,.12),
  gold:preset('#86cdf3','#ffeeb2','#ffd23f',.42,1,0,'#c9cf8a','#4c8f46','#f2e36a',1.05,.8,.6)
};
const now={};for(const k in skies.dawn)now[k]=skies.dawn[k].isColor?skies.dawn[k].clone():skies.dawn[k];
const skyFrag=`varying vec2 u;uniform vec3 a,b,c,hill;uniform float sunY,sun,star,cloud,t,asp,off;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=k*n(p);p*=2.1;k*=.5;}return s;}
  void main(){
    float y=u.y;vec3 col=mix(c,b,smoothstep(.16,.5,y));col=mix(col,a,smoothstep(.44,1.,y));
    vec2 p=vec2((u.x-.5)*asp+off*.02,y-sunY);float d=length(p);
    float ray=.5+.5*sin(atan(p.y,p.x)*14.+t*.15);
    col=mix(col,vec3(1.,.86,.36),sun*exp(-d*4.2)*(.62+.16*ray));
    col=mix(col,vec3(1.,.82,.24),sun*(1.-smoothstep(.118,.124,d)));
    float cl=smoothstep(.5,.82,fb(vec2(u.x*asp*3.+t*.018,y*8.)))*smoothstep(.3,.5,y)*(1.-smoothstep(.86,1.,y));
    col=mix(col,vec3(1.),cl*cloud);
    vec2 g=vec2(u.x*asp,y)*46.,id=floor(g);float r=h(id);
    float s=step(.93,r)*smoothstep(.13,.0,length(fract(g)-.5+.3*(vec2(h(id+3.),h(id+7.))-.5)))*(.55+.45*sin(t*(1.+r*2.)+r*90.));
    col+=s*star*smoothstep(.25,.6,y)*vec3(1.,.97,.8);
    float x=u.x*asp+off*.05,h1=.225+.035*sin(x*4.+.6)+.012*sin(x*11.),h2=.175+.03*sin(x*5.2+2.4);
    col=mix(col,mix(hill,c,.45),1.-smoothstep(h1-.002,h1+.002,y));
    col=mix(col,hill,1.-smoothstep(h2-.002,h2+.002,y));
    col+=(h(gl_FragCoord.xy)-.5)*.0016;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`;
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{a:{value:now.a},b:{value:now.b},c:{value:now.c},hill:{value:now.hill},sunY:{value:0},sun:{value:0},star:{value:0},cloud:{value:0},t:{value:0},asp:{value:1},off:{value:0}},
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:skyFrag}));
sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);


const hemi=new T.HemisphereLight('#f4fbff','#8fae6a',2.2),key=new T.DirectionalLight('#fff4d0',2.7),back=new T.DirectionalLight('#9bd6f7',1.4);
key.position.set(-3,6,8);back.position.set(5,1,2);scene.add(hemi,key,back);

/* ---------- Grass ---------- */
const BL=3600,blade=new T.PlaneGeometry(1,1,1,5);blade.translate(0,.5,0);
const gg=new T.InstancedBufferGeometry();gg.index=blade.index;gg.setAttribute('position',blade.attributes.position);
const seed=new Float32Array(BL*4);
{const rows=Array.from({length:BL},()=>[rnd(-1,1),Math.random(),Math.random(),Math.random()]).sort((a,b)=>b[1]-a[1]);rows.forEach((r,i)=>seed.set(r,i*4))}
gg.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));gg.instanceCount=BL;
const grass=new T.Mesh(gg,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},W:{value:1},H:{value:H},lift:{value:0},wind:{value:0},g0:{value:now.g0},g1:{value:now.g1},haze:{value:now.hill}},
  vertexShader:`attribute vec4 seed;uniform float t,W,H,lift,wind;varying float y;varying float far;varying float s;
  void main(){float d=seed.y,z=mix(1.6,-9.,d),k=(12.-z)/12.;y=position.y;far=d;s=seed.w;
    float h=(.5+seed.z*.75)*(1.+.25*d),w=.05*(1.-y*.92)*(1.+d*.5);
    float sway=(sin(t*1.5+seed.x*7.+seed.y*4.)*.16+sin(t*.7+seed.x*3.)*.12+wind*.2+(seed.w-.5)*.5)*y*y*h;
    vec3 p=vec3(seed.x*W*.62*k+position.x*w+sway,(-.52+d*.2+lift)*H*k+y*h,z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform vec3 g0,g1,haze;varying float y;varying float far;varying float s;void main(){vec3 c=mix(g0,g1,pow(y,1.3)*(.55+.45*s));c=mix(c,haze,far*.45);gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`}));
grass.frustumCulled=false;scene.add(grass);

/* ---------- Flowers ---------- */
const petal=(len,wid,point,cup,curl,base,tip)=>{
  const g=new T.PlaneGeometry(1,1,6,12),p=g.attributes.position,col=new Float32Array(p.count*3),a=C(base),b=C(tip),c=new T.Color();
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,t=p.getY(i)+.5,prof=Math.pow(Math.sin(Math.PI*Math.pow(clamp(t*.985+.012),point?.8:.52)),point?.95:.6);
    p.setXYZ(i,u*wid*.5*prof,t*len,cup*Math.sin(t*Math.PI*.8)-curl*t*t+u*u*wid*.28*prof);
    c.copy(a).lerp(b,Math.pow(t,.8)).multiplyScalar(1-.13*Math.exp(-u*u*26)*(1-t));col.set([c.r,c.g,c.b],i*3);
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();return g;
};
const velvet=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72,sheen:.7,sheenRoughness:.5,sheenColor:C('#ffffff')});
const gold=new T.MeshStandardMaterial({color:'#f2ad12',roughness:.8}),leafM=new T.MeshStandardMaterial({color:'#4f9a4f',roughness:.75,side:T.DoubleSide});
const kinds={
  lily:{rows:[[7,petal(1,.52,true,.3,.42,'#4f9fdc','#bfe6fb'),.12],[6,petal(.82,.42,true,.3,.3,'#3f8fd0','#a5d9f7'),.42]],heart:.13,stamen:true},
  sun:{rows:[[13,petal(1,.36,false,.18,.24,'#f3a50f','#ffe060'),.08],[13,petal(.8,.32,false,.2,.16,'#f7b51c','#ffe986'),.38]],heart:.27},
  daisy:{rows:[[11,petal(1,.36,false,.15,.2,'#dfeff6','#ffffff'),.1]],heart:.27},
  forget:{rows:[[5,petal(1,1.02,false,.16,.2,'#6db7ea','#a9dbf8'),.1]],heart:.24}
};
const flower=(kind,num)=>{
  const k=kinds[kind],g=new T.Group(),piv=[];
  (num&&kind==='lily'?k.rows.slice(0,1):k.rows).forEach(([n,geo,tilt],r)=>{for(let i=0;i<n;i++){const spin=new T.Group(),hinge=new T.Group();spin.rotation.z=(i+r*.5)/n*Math.PI*2;hinge.position.y=k.heart*.55;hinge.position.z=r*.06+(i%2)*.012;hinge.add(new T.Mesh(geo,velvet));spin.add(hinge);g.add(spin);piv.push([hinge,tilt,i/n*.25+r*.15])}});
  if(num){
    const chip=new T.Mesh(new T.CylinderGeometry(.44,.46,.16,48),new T.MeshStandardMaterial({color:'#fff3b8',roughness:.6}));chip.rotation.x=Math.PI/2;chip.position.z=.34;g.add(chip);
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#fffbe6';x.fillRect(0,0,256,256);x.fillStyle='#0b2c47';x.font='400 176px "Yeseva One",Georgia,serif';x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(num);x.fillText(num,128,128+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const n=new T.Mesh(new T.CircleGeometry(.44,48),new T.MeshBasicMaterial({map:t}));n.position.z=.422;g.add(n);
  }else if(k.stamen){
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2,r=.13,m=new T.Mesh(new T.CapsuleGeometry(.032,.3,4,8),gold);m.position.set(Math.cos(a)*r,Math.sin(a)*r,.3);m.rotation.set(Math.PI/2-Math.sin(a)*.45,0,-Math.cos(a)*.45);g.add(m)}
  }else{
    const m=new T.Mesh(new T.SphereGeometry(k.heart,24,16),gold);m.scale.z=.6;m.position.z=.12;g.add(m);
    const dots=new T.InstancedMesh(new T.SphereGeometry(k.heart*.13,6,5),new T.MeshStandardMaterial({color:'#ffcf3a',roughness:.7}),46),o=new T.Object3D();
    for(let i=0;i<46;i++){const a=i*2.39996,r=Math.sqrt(i/46)*k.heart*.92;o.position.set(Math.cos(a)*r,Math.sin(a)*r,.12+Math.sqrt(Math.max(k.heart**2-r*r,0))*.6);o.updateMatrix();dots.setMatrixAt(i,o.matrix)}g.add(dots);
  }
  g.userData.open=v=>piv.forEach(([h,tilt,late])=>{const e=clamp((v*1.45-late)),s=1-(1-e)**3;h.rotation.x=mix(1.42,tilt,s);h.scale.setScalar(mix(.55,1,s))});
  g.userData.open(0);return g;
};
const plant=(kind,side=1,num)=>{
  const g=new T.Group(),head=flower(kind,num);g.add(head);g.userData.head=head;
  const path=new T.CatmullRomCurve3([[0,0,-.05],[side*.12,-1,-.25],[side*.05,-2.4,-.35],[-side*.3,-5,-.4]].map(p=>new T.Vector3(...p)));
  g.add(new T.Mesh(new T.TubeGeometry(path,30,.055,8),leafM));
  const lg=petal(1.1,.4,true,.2,.35,'#3d8443','#8fc767');
  for(const[y,s]of[[-1.7,1],[-2.5,-1]]){const l=new T.Mesh(lg,velvet);l.position.set(side*.08,y,-.3);l.rotation.z=-s*1.05;g.add(l)}
  g.scale.setScalar(.001);g.visible=false;scene.add(g);return g;
};
try{await document.fonts.load('400 176px "Yeseva One"','2027')}catch{}
const his=plant('lily',-1),hers=plant('sun',1);
// A row in the grass that opens one by one as the poem is read
const garden=[['sun',-.86,.235,.4],['daisy',-.56,.185,.36],['lily',-.27,.25,.46],['sun',.06,.195,.44],['forget',.37,.255,.36],['daisy',.62,.19,.34],['lily',.87,.24,.42]].map(([k,x,y,r],i)=>{const g=plant(k,i%2?1:-1);g.userData={...g.userData,x,y,r,v:0};return g});

/* ---------- Whole flowers as single meshes, for the bloom and the desk ---------- */
const kept={};
const baked=kind=>{
  if(kept[kind])return kept[kind];
  const g=flower(kind);g.userData.open(1);g.updateMatrixWorld(true);const P=[],N=[],K=[],I=[],v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
  g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const a=o.geometry.attributes,base=P.length/3,c=o.material.color;nm.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();P.push(v.x,v.y,v.z);N.push(n.x,n.y,n.z);a.color?K.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i)):K.push(c.r,c.g,c.b)}
    for(let i=0;i<o.geometry.index.count;i++)I.push(base+o.geometry.index.getX(i))});
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('color',new T.Float32BufferAttribute(K,3));q.setIndex(I);return kept[kind]=q;
};
// Flowers that flood the screen, then fall away
const KN=['sun','lily','daisy','forget'],flood=KN.map(k=>{const m=new T.InstancedMesh(baked(k),velvet,40);m.frustumCulled=false;m.visible=false;scene.add(m);return m});
let wall=[],grow=0,part=1;
const lay=()=>{const n=Math.min(150,Math.max(92,Math.round(W*H*2.7))),cell=Math.sqrt(W*H/n)*1.02,cols=Math.ceil(W/cell)+1,rows=Math.ceil(H/cell)+1;wall=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const px=(x-(cols-1)/2+(y%2)*.5-.25)*cell+rnd(-.12,.12)*cell,py=(y-(rows-1)/2)*cell+rnd(-.12,.12)*cell;wall.push({x:px,y:py,z:rnd(-.35,.55),r:cell*rnd(.82,1.12),a:rnd(0,6),k:(x*2+y*3+(Math.random()<.3?1:0))%4,d:Math.hypot(px/W,py/H)*.75+rnd(0,.12)})}
  if(wall.length>156){const m=Math.max(...KN.map((_,k)=>wall.filter(f=>f.k===k).length));if(m>40)wall=wall.filter((f,i)=>i%2||Math.random()<.6)}};
const drawFlood=(dt,v)=>{
  if(v==='bloom'){if(part>0){part=0;grow=0;lay()}grow=calm?1:Math.min(grow+dt/2.3,1)}else if(part<1)part=calm?1:Math.min(part+dt/1.9,1);
  const on=part<1&&grow>0;flood.forEach(m=>{m.visible=on});if(!on)return;
  const n=[0,0,0,0];for(const f of wall){if(n[f.k]>=40)continue;const g=clamp((grow*1.9-f.d*1.35)),b=1+1.7*Math.pow(g-1,3)+.7*Math.pow(g-1,2),e=part*part,o=1+e*2.6;
    o3.position.set(f.x*o,f.y*o-e*2.4+Math.sin(t*1.2+f.a)*.02,f.z+1+e*3);o3.rotation.set(-.12+Math.sin(t*.9+f.a)*.1+eye.y*.15,Math.cos(t*.8+f.a)*.12+eye.x*.2,f.a+(1-g)*2.4+e*2);o3.scale.setScalar(Math.max(f.r*b*.94*(1-e*.55),.0001));o3.updateMatrix();flood[f.k].setMatrixAt(n[f.k]++,o3.matrix)}
  flood.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true});
};

/* ---------- Fireflies. They can gather into a heart. ---------- */
const FN=340,fp=new Float32Array(FN*3),fh=new Float32Array(FN*3),fs=new Float32Array(FN);
for(let i=0;i<FN;i++){
  fp.set([rnd(-1,1),rnd(-1,1),rnd(-6,3)],i*3);fs[i]=Math.random();
  const a=i/FN*Math.PI*2,j=rnd(-.05,.05);fh.set([16*Math.sin(a)**3/16+j,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16+.08+rnd(-.05,.05),rnd(-.25,.35)],i*3);
}
const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fp,3));fg.setAttribute('heart',new T.BufferAttribute(fh,3));fg.setAttribute('s',new T.BufferAttribute(fs,1));
const flies=new T.Points(fg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},W:{value:1},H:{value:H},px:{value:1},k:{value:0},on:{value:0},c:{value:new T.Vector3}},
  vertexShader:`attribute vec3 heart;attribute float s;uniform float t,W,H,px,k,on;uniform vec3 c;varying float a;varying float q;
  void main(){float d=(12.-position.z)/12.,w=t*(.25+s*.3)+s*50.;
    vec3 p=vec3(position.x*W*.55*d+sin(w)*.5+sin(w*2.3)*.15,(position.y*.42-.1)*H*d+cos(w*1.3)*.4,position.z);
    float e=clamp(k*1.6-s*.6,0.,1.);e=e*e*(3.-2.*e);float beat=1.+.035*sin(t*2.6)*k;
    vec3 g=c+vec3(heart.xy*beat,heart.z);p=mix(p,g,e);p.z+=sin(e*3.14159)*1.6;
    a=on*(.35+.65*pow(.5+.5*sin(t*(1.2+s*2.)+s*80.),2.));a=mix(a,.75+.25*sin(t*3.+s*40.),e);q=s;
    vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(.16+.2*s*s)*mix(1.,.85,e)/-m.z;}`,
  fragmentShader:`varying float a;varying float q;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(1.-d,0.),2.4),o=smoothstep(.26,.12,d);vec3 c=q>.82?vec3(.45,.8,1.):vec3(1.,.78,.13);gl_FragColor=vec4(mix(c,vec3(1.,.98,.82),o),(g*.8+o)*a);
  #include <colorspace_fragment>
  }`}));
flies.frustumCulled=false;flies.renderOrder=5;scene.add(flies);

/* ---------- Loose petals: drifting, and wherever she taps ---------- */
const PN=110,loose=new T.InstancedMesh(petal(1,.7,false,.25,.2,'#ffffff','#ffffff'),velvet.clone(),PN),o3=new T.Object3D();loose.frustumCulled=false;scene.add(loose);
const bits=Array.from({length:PN},(_,i)=>{loose.setColorAt(i,C(['#9ad6f8','#ffd84a','#d8f0fc','#ffe98f'][i%4]));return{drift:i<26,p:new T.Vector3(rnd(-1,1)*4,rnd(-5,6),rnd(-5,2)),v:new T.Vector3,r:new T.Euler(rnd(0,6),rnd(0,6),rnd(0,6)),s:i<26?rnd(.12,.24):0,ph:rnd(0,6)}});
let nb=26;
const toss=(x,y,n=9,quiet)=>{if(calm)return;if(!quiet)gift.sfx.petals();for(let i=0;i<n;i++){const b=bits[26+(nb++-26)%(PN-26)];b.p.set(x,y,1);b.v.set(rnd(-1.7,1.7),rnd(.6,2.8),rnd(-.5,1));b.s=rnd(.13,.25)}};
const spot=(x,y)=>[(x/innerWidth-.5)*W,(.5-y/innerHeight)*H],unit=px=>px/innerHeight*H;
addEventListener('click',e=>{if(e.clientX||e.clientY)toss(...spot(e.clientX,e.clientY),9,!!e.target.closest('button,input'))});

/* ---------- Two faces ---------- */
const ink=new T.MeshStandardMaterial({color:'#0b2c47',roughness:.5});
const on=(u,v)=>new T.Vector3(Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)).multiplyScalar(1.005);
const line=(f,n=18)=>{const g=new T.Group(),pts=Array.from({length:n+1},(_,i)=>f(i/n*2-1));g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,.045,10),ink));for(const p of[pts[0],pts[n]]){const b=new T.Mesh(new T.SphereGeometry(.045,12,8),ink);b.position.copy(p);g.add(b)}return g};
const blush=new T.MeshBasicMaterial({color:'#ff9f8a',transparent:true,opacity:.45});
const face=color=>{
  const g=new T.Group();g.add(new T.Mesh(new T.SphereGeometry(1,64,48),new T.MeshPhysicalMaterial({color,roughness:.4,clearcoat:.7,clearcoatRoughness:.3})));
  for(const s of[-1,1]){g.add(line(t=>on(s*.38+t*.15,.2+.1*(1-t*t))));const c=new T.Mesh(new T.CircleGeometry(.13,24),blush);c.position.copy(on(s*.62,-.08)).multiplyScalar(1.012);c.lookAt(c.position.clone().multiplyScalar(2));c.scale.y=.7;g.add(c)}
  g.userData={k:null,mouth:null};g.scale.setScalar(.001);g.visible=false;scene.add(g);return g;
};
const bend=(g,k)=>{if(g.userData.k===k)return;g.userData.k=k;if(g.userData.mouth){g.remove(g.userData.mouth);g.userData.mouth.traverse(o=>o.geometry?.dispose())}g.add(g.userData.mouth=line(t=>on(t*.46,-.2+.06*k-k*.34*(1-t*t))))};
const ako=face('#74b9f4'),ikaw=face('#ffd23f');bend(ako,-.45);bend(ikaw,1);

/* ---------- Photos ---------- */
const loader=new T.TextureLoader(),frames=['#fffbe6','#ffd84a','#a9dcf7'].map(color=>new T.MeshStandardMaterial({color,roughness:.75}));
const card=(src,mw,mh,m)=>{
  const g=new T.Group();
  g.userData.load=()=>{if(g.userData.asked)return;g.userData.asked=true;loader.load(pic(src),t=>{
    t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;
    const r=t.image.width/t.image.height,w=Math.min(mw,mh*r),h=w/r,b=.1,x=w/2+b,y=h/2+b,c=.18,s=new T.Shape();
    s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.quadraticCurveTo(x,-y,x,-y+c);s.lineTo(x,y-c);s.quadraticCurveTo(x,y,x-c,y);s.lineTo(-x+c,y);s.quadraticCurveTo(-x,y,-x,y-c);s.lineTo(-x,-y+c);s.quadraticCurveTo(-x,-y,-x+c,-y);
    const f=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false}),frames[m]);f.position.z=-.08;
    const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));p.position.z=.004;g.add(f,p);
  })};return g;
};
const N=gift.photos.length,step=Math.PI*2/N,mw=2.7,mh=3.9,R=N*mw*1.15/(Math.PI*2);
const ring=new T.Group();ring.visible=false;scene.add(ring);
const cards=gift.photos.map((_,i)=>{const g=card(`photos/${String(i+1).padStart(2,'0')}.jpg`,mw,mh,i%3);ring.add(g);return g});
const us=card('photos/20.jpg',2.7,3.7,0);us.visible=false;scene.add(us);
let drag=null;
let goal=0,cur=0,shown=-1,born=0;
const label=()=>{const i=((Math.round(goal)%N)+N)%N;if(i!==shown){if(shown>=0&&drag)gift.sfx.snap();shown=i;const c=$('#cap');c.textContent=gift.photos[i];c.classList.remove('swap');void c.offsetWidth;c.classList.add('swap');$('#count').textContent=`${i+1} ng ${N}`}};
gift.turn=d=>{goal=Math.round(goal)+d;label()};
gift.enter=()=>{goal=0;cur=calm?0:-5;born=0;shown=-1;label()};
const stage=$('#stage');
stage.addEventListener('pointerdown',e=>{drag={x:e.clientX,g:goal,last:e.clientX};stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!drag)return;drag.last=e.clientX;goal=drag.g-(e.clientX-drag.x)/Math.min(300,innerWidth*.62);label()});
const drop=()=>{if(!drag)return;const far=Math.abs(drag.last-drag.x)>24,to=Math.round(goal);goal=to===Math.round(drag.g)&&far?to+(drag.last<drag.x?1:-1):to;drag=null;label()};
stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
stage.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();gift.turn(d)}});

/* ---------- Fireworks: rounds, hearts and flowers ---------- */
const M=1100,sparks=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial(),M);sparks.frustumCulled=false;scene.add(sparks);
const fire=Array.from({length:M},(_,i)=>{sparks.setColorAt(i,C('#fff'));return{life:0,p:new T.Vector3,v:new T.Vector3}});let nf=0;
const burst=n=>{
  if(n%2===0)gift.sfx.boom();
  const shape=n%3,c=C(['#ffd84a','#8fd0f4','#fffbe6'][Math.floor(Math.random()*3)]),c2=C(['#fffbe6','#ffd84a','#8fd0f4'][n%3]),o=new T.Vector3(rnd(-.42,.42)*W,rnd(.12,.42)*H,rnd(-3,-1));
  for(let k=0;k<72;k++){
    const i=nf++%M,b=fire[i],a=k/72*Math.PI*2;b.life=1;b.p.copy(o);
    if(shape===0)b.v.randomDirection().multiplyScalar(k%3?2.7:1.5);
    else if(shape===1)b.v.set(2.3*Math.sin(a)**3,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/7+.5,rnd(-.1,.1));
    else{const r=1.2+1.6*Math.abs(Math.sin(a*3));b.v.set(Math.cos(a)*r,Math.sin(a)*r,rnd(-.2,.2))}
    sparks.setColorAt(i,k%4?c:c2);
  }
  sparks.instanceColor.needsUpdate=true;
};
gift.celebrate=()=>{if(!calm)for(let k=0;k<22;k++)setTimeout(()=>burst(k),300+k*430)};

/* ---------- The desk ---------- */
const su=sky.material.uniforms,desk=makeDesk({gl,gift,pic,baked,velvet,skyFrag,calm}),deskSky={...su,asp:{value:1.29},off:{value:0}};
const onDesk=v=>v==='dvd'||v==='menu'||v==='watch',pins=[...document.querySelectorAll('#menu nav button')],ray=new T.Raycaster(),pv=new T.Vector3();
addEventListener('click',e=>{if(gift.view()!=='menu'||e.target.closest('button'))return;ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),desk.cam);
  for(const h of ray.intersectObjects(Object.values(desk.items),true)){let o=h.object;while(o&&!o.userData.go)o=o.parent;if(o)return gift.go(o.userData.go)}});

/* ---------- Every frame ---------- */
const size=()=>{gl.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();W=H*cam.aspect;sky.material.uniforms.asp.value=cam.aspect;desk.size(cam.aspect);grass.material.uniforms.W.value=W;flies.material.uniforms.W.value=W;flies.material.uniforms.px.value=innerHeight*gl.getPixelRatio()*1.6};
size();addEventListener('resize',size);
const look={x:0,y:0},eye={x:0,y:0};
addEventListener('pointermove',e=>{look.x=e.clientX/innerWidth*2-1;look.y=e.clientY/innerHeight*2-1});
const put=(g,x,y,r,dt,k=7)=>{if(!g.visible&&r>0){g.position.x=x;g.position.y=y}g.position.x=soft(g.position.x,x,k*1.4,dt);g.position.y=soft(g.position.y,y,k*1.4,dt);g.scale.setScalar(Math.max(soft(g.scale.x,r,k,dt),.001));g.visible=g.scale.x>.004};
const pickSky=v=>v==='cover'?(gift.party?'night':'dawn'):onDesk(v)?(Date.now()>=Date.parse('2027-01-01T00:00:00+08:00')?'dawn':'night'):v==='bloom'?'dawn':v==='landas'?'day':v==='liham'?'gold':v==='litrato'?'dusk':v==='tula'?['night','night','night','dusk','day','day','gold'][gift.tone()]:gift.done()&&!us.visible&&$('#us').hidden?'gold':gift.done()?'night':'day';
const lifts={cover:0,bloom:0,dvd:-.2,menu:-.2,watch:-.2,liham:-.1,tula:0,litrato:-.13,landas:-.12,ngiti:-.08};
let last=performance.now(),t=0,lift=-.2,spin=0,prev='',heart=0,openH=0,fly=1;
const frame=ms=>{
  requestAnimationFrame(frame);
  const dt=Math.min((ms-last)/1000,.05);last=ms;if(document.hidden)return;
  if(!calm)t+=dt;
  eye.x=soft(eye.x,look.x,4,dt);eye.y=soft(eye.y,look.y,4,dt);
  const v=gift.view(),s=skies[pickSky(v)],k=calm?1:1-Math.exp(-2.2*dt);
  for(const n in s)s[n].isColor?now[n].lerp(s[n],k):now[n]=mix(now[n],s[n],k);
  const u=sky.material.uniforms;u.sunY.value=now.sunY;u.sun.value=now.sun;u.star.value=now.star;u.cloud.value=now.cloud;u.t.value=t;u.off.value=eye.x;
  {const l=onDesk(v)?.95:now.lum;hemi.intensity=2.2*l;key.intensity=2.7*l;back.intensity=1.4*l}
  lift=soft(lift,lifts[v],2.4,dt);
  const gu=grass.material.uniforms;gu.t.value=t;gu.lift.value=lift;gu.wind.value=eye.x;
drawFlood(dt,v);

  // Two flowers, leaning in
  {const c=v==='cover',b=$('#hero').getBoundingClientRect(),r=c?Math.min(unit(b.height)*.36,unit(b.width)*.27):0,[x,y]=c?spot(b.left+b.width/2,b.top+b.height*.43):[0,0];
   openH=soft(openH,c?1:0,c?1.1:5,dt);
   for(const[g,sd,i]of[[his,-1,0],[hers,1,1]]){
     put(g,c?x+sd*r*.93:g.position.x,c?y-(i?.05:-.1)*r:g.position.y,r,dt);g.position.z=i?.5:0;
     g.rotation.z=-sd*.12+Math.sin(t*.8+i*.7)*.035;
     g.userData.head.userData.open(openH);g.userData.head.rotation.set(-.12+eye.y*.25+Math.sin(t*.9+i)*.05,-sd*.38+eye.x*.4+Math.sin(t*.7+i*2)*.07,Math.sin(t*.5+i)*.06);
   }}

  garden.forEach((g,i)=>{
    const d=g.userData,want=v==='tula'?clamp(gift.tone()*7/6-i):v==='ngiti'&&gift.done()&&!$('#us').hidden?1:0;
    d.v=soft(d.v,want,want?1.5:4,dt);
    put(g,d.x*W*.48,(-.5+d.y+lift-(v==='ngiti'?.05:0))*H,want?d.r:d.v*d.r*.6,dt,3);g.position.z=-1+(i%3)*.6;
    if(g.visible){d.head.userData.open(d.v);d.head.rotation.set(-.35+Math.sin(t*.8+i)*.08,eye.x*.3+Math.sin(t*.6+i)*.2,0);g.rotation.z=Math.sin(t*.9+i*1.4)*.05}
  });

  // Faces; they bump together once the smiles match
  const pair=$('#pair'),faces=v==='ngiti'&&!pair.hasAttribute('hidden');
  if(faces){const b=pair.getBoundingClientRect(),q=b.width/520,near=gift.done()?26:0;
    [[ako,136+near],[ikaw,384-near]].forEach(([g,cx])=>{const[x,y]=spot(b.left+cx*q,b.top+126*q);put(g,x,y,unit(114*q),dt)});bend(ako,-.45+1.45*gift.smile())}
  else for(const g of[ako,ikaw])put(g,g.position.x,g.position.y,0,dt);
  [ako,ikaw].forEach((g,i)=>{const sd=i?-1:1,hop=faces&&gift.done()?Math.abs(Math.sin(t*6.5))*.06:0;g.position.y+=hop;g.rotation.set(eye.y*.3+Math.sin(t*1.3+i)*.06,eye.x*.4+sd*(gift.done()?.42:.16)+Math.sin(t*.9+i*2)*.1,-sd*(gift.done()?.16:.03)+Math.sin(t*1.1+i)*.05)});

  // Photo ring, spiralling in
  if(onDesk(v))cards.forEach((c,i)=>{if(i<3||i>N-3)c.userData.load()});
  ring.visible=v==='litrato';
  if(ring.visible){
    cards.forEach(c=>c.userData.load());born=calm?1:Math.min(born+dt/2.2,1);cur=soft(cur,goal,born<1?2.6:7,dt);
    const b=stage.getBoundingClientRect(),[x,y]=spot(b.left+b.width/2,b.top+b.height/2),q=Math.min(unit(b.height)*.96/(mh+.2),W*.8/(mw+.2)),e=1-(1-born)**3;
    ring.scale.setScalar(q);ring.position.set(x,y,-R*q);ring.rotation.set(eye.y*.03,-cur*step+eye.x*.03,0);
    cards.forEach((c,i)=>{
      const off=((i-cur)%N+N*1.5)%N-N/2,near=Math.max(1-Math.abs(off),0),rr=R*(1+(1-e)*.8)+near*.35;
      c.position.set(Math.sin(i*step)*rr,(1-e)*Math.sin(i*1.7)*7+(calm?0:Math.sin(t*1.1+i)*.05),Math.cos(i*step)*rr);
      c.rotation.set(0,i*step,Math.sin(i*2.4)*.06*(1-near));
    });
  }

  // The last photo, inside a heart of fireflies
  const box=$('#us');us.visible=v==='ngiti'&&!box.hidden;
  const fu=flies.material.uniforms;
  if(v==='ngiti')us.userData.load();
  if(us.visible){
    spin=soft(spin,1,2,dt);const b=box.getBoundingClientRect(),[x,y]=spot(b.left+b.width/2,b.top+b.height/2),q=Math.min(unit(b.height)/3.9,W*.9/2.9);
    us.scale.setScalar(Math.max(spin,.01)*q);us.position.set(x,y,(1-spin)*-6);us.rotation.set(eye.y*.15,(1-spin)*Math.PI*4+eye.x*.3+Math.sin(t*.9)*.1,0);
    fu.c.value.set(x,y,.3);
    const hs=Math.min(W*.46,unit(b.height)*.74);if(flies.userData.hs!==hs){flies.userData.hs=hs;const a=fg.attributes.heart;for(let i=0;i<FN;i++)a.setXY(i,fh0[i*2]*hs,fh0[i*2+1]*hs);a.needsUpdate=true}
  }else spin=0;
  heart=soft(heart,us.visible&&spin>.55?1:0,us.visible?1.1:4,dt);
  fu.t.value=t;fu.k.value=heart;fly=soft(fly,v==='tula'||v==='litrato'?.5:1,3,dt);fu.on.value=now.fly*fly;

  bits.forEach((b,i)=>{
    if(b.drift){b.p.y-=dt*(.28+b.s);b.p.x+=Math.sin(t*.7+b.ph)*dt*.35;const z=(12-b.p.z)/12;if(b.p.y<-H*.6*z){b.p.y=H*.6*z;b.p.x=rnd(-.55,.55)*W*z}}
    else if(b.s>0){b.v.y-=2.1*dt;b.v.multiplyScalar(1-1.1*dt);b.p.addScaledVector(b.v,dt);b.s=Math.max(b.s-dt*.075,0)}
    b.r.x+=dt*(.6+b.ph*.12);b.r.y+=dt*.7;o3.position.copy(b.p);o3.rotation.copy(b.r);o3.scale.setScalar(b.drift&&v==='litrato'?b.s*.7:b.s);o3.updateMatrix();loose.setMatrixAt(i,o3.matrix)});
  loose.instanceMatrix.needsUpdate=true;
  o3.rotation.set(0,0,0);
  sparks.visible=fire.some(b=>b.life>0);
  if(sparks.visible)fire.forEach((b,i)=>{if(b.life>0){b.life-=dt*.5;b.v.y-=.75*dt;b.v.multiplyScalar(1-.85*dt);b.p.addScaledVector(b.v,dt)}o3.position.copy(b.p);o3.scale.setScalar(Math.max(b.life,0)*.042);o3.updateMatrix();sparks.setMatrixAt(i,o3.matrix)});
  sparks.instanceMatrix.needsUpdate=true;
  // The desk goes underneath; petals and flowers stay on top
  const d=onDesk(v),was=d&&!prev;if(v==='dvd'&&prev!=='dvd')desk.reset();else if(d&&!prev&&v!=='dvd')desk.playing();prev=d?v:'';
  for(const o of[sky,grass,flies])o.visible=!d;his.visible&&=!d;hers.visible&&=!d;if(d)garden.forEach(g=>{g.visible=false});
  if(d){
    desk.update(dt,t,v,eye,deskSky);gl.autoClear=true;gl.render(desk.scene,desk.cam);
    if(v==='menu')for(const b of pins){const o=desk.items[b.dataset.go];pv.copy(o.userData.pin);o.localToWorld(pv);pv.project(desk.cam);const w=b.offsetWidth,dock=$('#music'),x=Math.min(Math.max((pv.x*.5+.5)*innerWidth-w/2,8),innerWidth-w-8);const y=Math.min((.5-pv.y*.5)*innerHeight,(innerWidth>899||dock.classList.contains('off')?innerHeight:dock.offsetTop)-54);b.style.transform=`translate(${x}px,${y}px)`;b.style.opacity=gift.focus?0:1}
    gl.autoClear=false;gl.clearDepth();
  }else gl.autoClear=true;
  gl.render(scene,cam);
};
const fh0=new Float32Array(FN*2);for(let i=0;i<FN;i++){fh0[i*2]=fh[i*3];fh0[i*2+1]=fh[i*3+1]}
document.body.classList.add('has3d');gift.is3d=true;label();
requestAnimationFrame(frame);
