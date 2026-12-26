// Many small real things that can change places together. Every one keeps its identity while the picture around it changes.
import * as THREE from 'three';
export const U = { time: { value: 0 }, bg: { value: new THREE.Color(0, 0, 0) }, fog: { value: new THREE.Vector2(40, 200) }, eye: { value: new THREE.Vector3() }, touch: { value: new THREE.Vector3(0, -999, 0) }, px: { value: 1 }, pulse: { value: -99 }, rim: { value: 0 }, wake: { value: 999 } };
export const FOG = `uniform float time; uniform vec3 bg, eye, touch; uniform vec2 fog; uniform float show, pulse, rim, wake;
vec3 far_(vec3 c, vec3 w){ float f=smoothstep(fog.x,fog.y,distance(w,eye)); c=mix(c,bg,max(f,1.-show)); if(wake<900.){ float q=distance(w,vec3(0.,-4.,51.)), on=smoothstep(wake+5.,wake-9.,q), l=dot(c,vec3(.3,.55,.15)); vec3 z=mix(bg*.55,vec3(.27,.30,.62),min(1.,l*1.35))+vec3(.55,.10,.30)*exp(-q*q/190.)*(l*1.5+.05); c=mix(z,c,on)+vec3(1.,.42,.55)*exp(-pow((q-wake)/4.5,2.))*step(.5,wake)*(l*1.5+.03); } return c; }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;
export const shared = more => ({ time: U.time, bg: U.bg, fog: U.fog, eye: U.eye, touch: U.touch, pulse: U.pulse, rim: U.rim, wake: U.wake, show: { value: 1 }, ...more });

const VERT = `${FOG}
attribute vec3 p0,p1,s0,s1; attribute vec4 q0,q1,c0,c1; attribute float dl; uniform float k, stag, arc, hot, lift, sway; uniform vec3 tint;
varying vec3 vC,vN,vW; varying vec2 vU; varying float vG,vH,vI;
vec3 rot(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ float id=float(gl_InstanceID), t=clamp(k*(1.+stag)-dl*stag,0.,1.); t=t*t*t*(t*(t*6.-15.)+10.); vec4 q=dot(q0,q1)<0.?mix(q0,-q1,t):mix(q0,q1,t); q=normalize(q); float mid=sin(t*3.14159);
  vec3 s=mix(s0,s1,t), p=mix(p0,p1,t)+mid*arc*(vec3(h1(id),h1(id+7.),h1(id+13.))-.5); vH=abs(id-hot)<.5?1.:0.; s*=1.+vH*.35; vec4 c=mix(c0,c1,t);
  vec3 n=rot(q,normal); if(sway>0.){ float d=distance(p,touch); float a=exp(-d*d/(lift*lift)); float w=sin(time*.9+h1(id)*6.28+p.x*.3)*.5+.5; q=normalize(q+vec4(sin(id),cos(id*1.7),0,0)*(a*.55+sway*.06*w)); p+=rot(q,vec3(0,0,1))*a*sway*1.4; n=rot(q,normal); }
  vec4 w=modelMatrix*vec4(p+rot(q,position*s),1.); vC=c.rgb*tint; vG=c.a; vN=mat3(modelMatrix)*n; vW=w.xyz; vU=uv; vI=id; gl_Position=projectionMatrix*viewMatrix*w; if(s.x*s.y<=0.) gl_Position=vec4(2,2,2,1); }`;
const HEAD = `${FOG} varying vec3 vC,vN,vW; varying vec2 vU; varying float vG,vH,vI; uniform float k;`;
const STYLES = {
  // a block of cloth: flat ink, lit a little from above
  stitch: `void main(){ vec3 n=normalize(vN); float l=.42+.5*max(0.,n.y)+.22*max(0.,dot(n,normalize(vec3(-.5,.3,.8)))); float e=smoothstep(0.,.1,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y))); vec3 c=vC*l*mix(.62,1.,e)*(1.+vG*1.4); if(rim>.01){ float q=distance(vW.xz,vec2(0.,-23.)), r=(time-pulse)*34., wave=exp(-pow((q-r)/2.2,2.))*exp(-max(r,0.)*.012)*step(0.,time-pulse); float y=vW.y/3.45, f=fwidth(y), tier=(1.-smoothstep(f*.9,f*1.9+.02,abs(fract(y+.5)-.5)))*smoothstep(5.,9.,vW.y)*(1.-abs(n.y)); c+=rim*(vec3(1.,.66,.20)*tier*.55*smoothstep(.9,.2,f)+vec3(1.,.74,.32)*wave*(.35+1.1*(1.-e))); } c=mix(c,vec3(1.),vH*.55); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // a heavy sign: its face has one ink, its sides another
  slab: `void main(){ vec3 n=normalize(vN); float f=smoothstep(.55,.8,abs(n.z)); vec3 c=mix(mix(vC,bg,.42)*(.86+.22*n.y),vC,f)*(1.+vG); c=mix(c,vec3(1.),vH*.55); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // a twisted thread
  thread: `void main(){ float x=vU.x*2.-1.; if(abs(x)>1.) discard; float tw=.5+.5*sin(vU.y*vG*60.+x*2.6); vec3 c=vC*(.35+.65*sqrt(1.-x*x))*mix(.7,1.12,tw); c=mix(c,vec3(1.),vH*.6); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // gold leaf: thin, creased, torn at the edge, and it takes its light from your hand
  leaf: `void main(){ vec2 u=vU*2.-1.; float r=max(abs(u.x),abs(u.y)); float edge=n2(vU*7.+vI*3.)*.22+n2(vU*23.+vI)*.08; if(r>1.-edge) discard; vec2 g=vU*4.+vI*1.7; float a=n2(g),b=n2(g+vec2(.12,0)),d=n2(g+vec2(0,.12)); vec3 n=normalize(vN+vec3((a-b)*3.4,(a-d)*3.4,0.)); vec3 v=normalize(eye-vW); if(dot(n,v)<0.) n=-n; vec3 L=normalize(touch+vec3(0,0,7.)-vW), h=normalize(L+v); float sp=pow(max(0.,dot(n,h)),22.), sk=pow(max(0.,dot(n,normalize(v+vec3(-.45,.75,.2)))),9.); float near=exp(-distance(touch,vW)*.09);
    vec3 c=vC*(.46+.42*max(0.,dot(n,normalize(vec3(-.3,.8,.5))))+.3*max(0.,dot(n,v))); c+=vec3(1.,.66,.22)*(sk*.34+sp*(.12+near*.8)); float cr=smoothstep(.47,.5,a)*smoothstep(.53,.5,a); c*=1.-cr*.35; c*=1.+vG; c=mix(c,vec3(1.,.96,.85),vH*.7); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // a slim leaf of gold, drawn with a brush: pointed at both ends, a fine line in the middle
  petal: `void main(){ vec2 u=vU*2.-1.; float w=pow(max(0.,1.-u.x*u.x),.8)*(1.-.28*u.x), e=abs(u.y)/max(w,.001); if(e>1.) discard; vec3 n=normalize(vN), v=normalize(eye-vW); if(dot(n,v)<0.) n=-n; vec3 L=normalize(touch+vec3(0,0,6.)-vW), h=normalize(L+v); float near=exp(-distance(touch,vW)*.16), sp=pow(max(0.,dot(normalize(n+vec3(0,u.y*.5,0.)),h)),14.); vec3 c=vC*(.66+.3*max(0.,dot(n,v))+.24*(1.-e)); c*=1.-.34*smoothstep(.16,.02,abs(u.y)); c+=vec3(1.,.74,.34)*sp*(.10+near*.75); c+=vec3(1.,.8,.4)*near*.22; c*=1.+vG; c=mix(c,vec3(1.,.97,.88),vH*.8); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // the same leaf, drawn in gold lines on lacquer: an edge, a spine and fine ribs. From far away it closes to plain gold
  gilt: `void main(){ vec2 u=vU*2.-1.; float w=pow(max(0.,1.-u.x*u.x),.9)*(1.-.34*u.x), e=abs(u.y)/max(w,.001); if(e>1.) discard; vec3 n=normalize(vN), v=normalize(eye-vW); if(dot(n,v)<0.) n=-n; vec3 L=normalize(touch+vec3(0,0,6.)-vW), h=normalize(L+v); float near=exp(-distance(touch,vW)*.22), px=fwidth(u.x), big=smoothstep(.09,.03,px); float edge=smoothstep(.76,.80,e)*(1.-smoothstep(.985,1.,e)), in2=smoothstep(.52,.56,e)*(1.-smoothstep(.62,.66,e)), sp=1.-smoothstep(.05,.09,abs(u.y)), rb=abs(fract((u.x-abs(u.y)*.55)*9.)-.5), rib=(1.-smoothstep(.10,.18,rb))*step(e,.55); float g=max(max(edge,in2*.8),max(sp,rib*.85)); g=mix(1.,g,big); vec3 gold=vC*(.92+.25*max(0.,dot(n,v)))+vec3(1.,.72,.3)*(pow(max(0.,dot(n,h)),18.)*(.08+near*.5)+near*.16); vec3 c=mix(mix(vec3(.30,.03,.01),gold,.16),gold,g); c*=1.+vG; c=mix(c,vec3(1.,.97,.88),vH*.7); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // a piece of data as a light: a frame, a core, and a glow around it
  pixel: `void main(){ vec2 u=(vU*2.-1.)*2.2, a=abs(u); float m=max(a.x,a.y), w=fwidth(m), core=smoothstep(.62+w,.62,m), frame=smoothstep(w*1.2,0.,abs(m-.92)-.05), glow=exp(-max(0.,length(max(a-.8,0.)))*3.4)*smoothstep(2.2,1.5,m), corner=step(.62,min(a.x,a.y)); float beat=.82+.18*sin(time*2.2+vI*1.7); vec3 c=vC*(core*(.55+.75*vG)*beat+frame*(.45+.9*corner)+glow*.26*(.6+vG)); c+=vec3(1.)*core*vG*.22; c+=vH*(core*.28+frame*.8+glow*.3); gl_FragColor=vec4(c*show,1.); }`,
  // nothing but its colour, for very many very small things
  flat: `void main(){ vec3 c=mix(vC*(1.+vG),vec3(1.),vH*.5); gl_FragColor=vec4(far_(c,vW),1.); }`,
  // a soft round grain of light
  grain: `void main(){ vec2 u=vU*2.-1.; float r=dot(u,u); if(r>1.) discard; vec3 c=vC*(1.-r*.45)*(1.+vG); c=mix(c,vec3(1.),vH*.7); gl_FragColor=vec4(far_(c,vW),1.); }` };
export const BOX = () => { const g = new THREE.BoxGeometry(1, 1, 1); return g }, QUAD = () => new THREE.PlaneGeometry(1, 1);

export class Swarm { constructor(n, { style = 'stitch', geo = QUAD(), side = THREE.DoubleSide, stag = .6, arc = 0, lift = 3, sway = 0 } = {}) { const s = this; s.n = n; const g = s.geo = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, geo.attributes[a]); g.instanceCount = n;
    s.a = {}; for (const [name, w] of [['p0', 3], ['p1', 3], ['s0', 3], ['s1', 3], ['q0', 4], ['q1', 4], ['c0', 4], ['c1', 4], ['dl', 1]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); s.a[name] = b }
    for (let i = 0; i < n; i++) { s.a.q0.array[i * 4 + 3] = s.a.q1.array[i * 4 + 3] = 1 }
    s.u = shared({ k: { value: 1 }, stag: { value: stag }, arc: { value: arc }, hot: { value: -1 }, lift: { value: lift }, sway: { value: sway }, tint: { value: new THREE.Vector3(1, 1, 1) } }); s.mat = new THREE.ShaderMaterial({ uniforms: s.u, vertexShader: VERT, fragmentShader: HEAD + STYLES[style], side }); s.mesh = new THREE.Mesh(g, s.mat); s.mesh.frustumCulled = false; s.run = null; s.o = { p: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], c: [1, 1, 1, 0], d: 0 } }
  // where one of them is going to be
  at(i, v = new THREE.Vector3()) { return v.fromArray(this.a.p1.array, i * 3).applyMatrix4(this.mesh.matrixWorld) }
  ease(i) { const s = this.u.stag.value, d = this.a.dl.array[i], t = Math.max(0, Math.min(1, this.u.k.value * (1 + s) - d * s)); return t * t * t * (t * (t * 6 - 15) + 10) }
  freeze() { const { p0, p1, s0, s1, q0, q1, c0, c1 } = this.a; if (this.u.k.value >= 1) { p0.array.set(p1.array); s0.array.set(s1.array); q0.array.set(q1.array); c0.array.set(c1.array) } else for (let i = 0; i < this.n; i++) { const t = this.ease(i); for (const [a, b, w] of [[p0, p1, 3], [s0, s1, 3], [q0, q1, 4], [c0, c1, 4]]) for (let k = i * w; k < i * w + w; k++) a.array[k] += (b.array[k] - a.array[k]) * t } }
  // a new arrangement. f(i, o) fills in place, turn, size and ink
  to(f, secs = 1.6, { arc, stag } = {}) { const s = this, { p1, s1, q1, c1, dl } = s.a, o = s.o; s.freeze(); if (arc != null) s.u.arc.value = arc; if (stag != null) s.u.stag.value = stag; for (let i = 0; i < s.n; i++) { o.d = 0; o.c[3] = 0; o.q[0] = o.q[1] = o.q[2] = 0; o.q[3] = 1; f(i, o); p1.array.set(o.p, i * 3); s1.array.set(o.s, i * 3); q1.array.set(o.q, i * 4); c1.array.set(o.c, i * 4); dl.array[i] = o.d } for (const b of Object.values(s.a)) { b.clearUpdateRanges(); b.needsUpdate = true } s.u.k.value = secs ? 0 : 1; s.run = secs ? 1 / secs : null; if (!secs) { s.freeze(); for (const n of ['p0', 's0', 'q0', 'c0']) s.a[n].needsUpdate = true } return s }
  // one of them, right now
  put(i, o) { for (const [n, w] of [['p', 3], ['s', 3], ['q', 4], ['c', 4]]) if (o[n]) for (const e of ['0', '1']) { this.a[n + e].array.set(o[n], i * w); this.a[n + e].needsUpdate = true } }
  step(dt) { if (this.run) { this.u.k.value = Math.min(1, this.u.k.value + dt * this.run); if (this.u.k.value >= 1) this.run = null } }
  // the one nearest to the pointer, in pixels
  pick(px, py, view, reach = 26, ok) { const m = view.m, a = this.a.p1.array, W = view.W / 2, H = view.H / 2; let best = -1, bd = reach * reach, bz = 1e9; const e = m.elements, ox = this.mesh.matrixWorld.elements; for (let i = 0; i < this.n; i++) { if (this.a.s1.array[i * 3] <= 0 || ok && !ok(i)) continue; const x = a[i * 3] + ox[12], y = a[i * 3 + 1] + ox[13], z = a[i * 3 + 2] + ox[14], w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w <= 0) continue; const sx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w * W + W, sy = H - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * H, r = this.a.s1.array[i * 3] * view.focal / w * .5, d = (sx - px) ** 2 + (sy - py) ** 2, lim = Math.max(reach * .45, Math.min(120, r * 1.2)); if (d > lim * lim) continue; const score = d + w * .02; if (score < bd || best < 0) { bd = score; best = i } } return best }
}
export const hex = (h, g = 0) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, g];
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
export const turn = (x, y, z) => { _q.setFromEuler(_e.set(x, y, z)); return [_q.x, _q.y, _q.z, _q.w] };
export const frameOf = (x, y, z) => { _m.makeBasis(X.fromArray(x), Y.fromArray(y), Z.fromArray(z)); _q.setFromRotationMatrix(_m); return [_q.x, _q.y, _q.z, _q.w] };
export const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) };
