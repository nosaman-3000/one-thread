// The finished cloth. It's the cloth of the loom (cloth.js): the same figures, the same tall stitches, the same four colours on a dark ground.
// One stitch is one real transaction, in the order the blocks brought them.
// Yellow is a plain payment, orange a token, violet a program, lime a new program. The figure only decides which stitch of a block goes where, never how many there are.
import * as THREE from 'three'; import { FOG, shared, hex } from './swarm.js'; import { figure } from './figure.js'; import { kindOfAct } from './actions.js'; import { KIND } from './cloth.js';
export const CELL = .34, CX = .125, CY = CX * 2.15, MARGIN = 3, FRINGE = 9; const INK = { p: hex(KIND.p), t: hex(KIND.t), g: hex(KIND.g), c: hex(KIND.c) }, ORDER = ['p', 'c', 't', 'g'];
export class Fabric { constructor(scene, at) { const s = this; s.at = at; s.cols = s.rows = 0; s.list = []; s.u = shared({ tex: { value: null }, size: { value: new THREE.Vector2(1, 1) }, at: { value: new THREE.Vector3(...at) }, me: { value: new THREE.Vector2(-99, -99) }, hot: { value: new THREE.Vector2(-99, -99) }, glow: { value: 0 }, call: { value: 0 }, wove: { value: 0 }, hid: { value: 0 }, fresh: { value: 0 }, flash: { value: 0 }, sway: { value: 1 }, spot: { value: .3 } });
    s.mat = new THREE.ShaderMaterial({ uniforms: s.u, side: THREE.DoubleSide, vertexShader: `${FOG} uniform vec2 size; uniform vec3 at; uniform float sway,hid; varying vec2 vC; varying vec3 vW,vN;
vec3 put(vec2 c){ float x=(c.x-size.x*.5)*${CX}, y=(size.y*.5-c.y)*${CY}, d=clamp(c.y/size.y,0.,1.2); float z=sway*(sin(x*.34+time*.55+d*3.)*.42+sin(x*.13-time*.36+d*5.)*.5)*smoothstep(0.,.4,d); vec2 q=vec2(x+at.x,y+at.y)-touch.xy; z-=exp(-dot(q,q)/6.)*.7*sway; return vec3(x,y,z)+at; }
void main(){ vec2 c=vec2(mix(-${MARGIN}.,size.x+${MARGIN}.,position.x),mix(-1.6,size.y+${FRINGE}.,position.y)); vC=c; c.y-=hid; vec3 p=put(c), a=put(c+vec2(1.,0.)), b=put(c+vec2(0.,1.)); vN=normalize(cross(b-p,a-p)); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `${FOG} uniform sampler2D tex; uniform vec2 size,me,hot; uniform float hid,glow,call,wove,fresh,flash,spot; varying vec2 vC; varying vec3 vW,vN;
const vec3 PINK=vec3(1.,.15,.54), GOLD=vec3(1.,.74,.16), WOOD=vec3(.42,.24,.09), CORAL=vec3(.96,.29,.10);
void main(){ if(hid>.01&&vC.y<hid-.6) discard; vec2 c=vC, i=floor(c), f=fract(c)-.5, w=fwidth(c); float lod=smoothstep(.75,.28,max(w.x,w.y)); vec3 n=normalize(vN); if(n.z<0.) n=-n; vec3 L=normalize(vec3(-.45,.5,.75)), v=normalize(eye-vW); float light=.62+.66*max(0.,dot(n,L)), sheen=pow(max(0.,dot(reflect(-L,n),v)),7.); bool edge=c.x<0.||c.x>size.x; vec3 col;
  float warp=smoothstep(.36,.2,abs(f.x)), id=i.x+i.y*size.x;
  // the beam it hangs from, and the loose ends below
  if(c.y<0.){ float b=1.-abs(c.y+.8)/.8; col=mix(WOOD,vec3(.86,.52,.20),step(.93,fract((c.x+4.)/22.)))*(.4+.9*sqrt(max(0.,b))); gl_FragColor=vec4(far_(col*light*1.2,vW),1.); return; }
  if(c.y>size.y){ float k=floor((c.x+${MARGIN}.)/8.), len=(c.y-size.y)/${FRINGE}.; float q=(fract((c.x+${MARGIN}.)/8.)-.5)*3.; float r=.95*smoothstep(1.,.0,len*.35)*(1.-.55*smoothstep(.1,.26,len)+.5*smoothstep(.3,.6,len)); if(len>.72+.25*h1(k)||abs(q)>r||wove<.999) discard; vec3 t=mix(mix(CORAL,vec3(.48,.24,1.),mod(k,2.)),GOLD,step(.18,len)*step(len,.27)); col=t*(.45+.55*sqrt(max(0.,1.-q*q/(r*r))))*(.8+.2*sin(q*9.)); gl_FragColor=vec4(far_(col*light,vW),1.); return; }
  // the shuttle goes there and back: every row is laid from the other side
  float x=mod(i.y,2.)<.5?c.x:size.x-c.x, done=wove*(size.y+.001)-i.y-clamp(x/size.x,0.,1.); 
  if(done<0.){ if(warp<.5||max(w.x,w.y)>.75&&mod(i.x,2.)<.5) discard; vec3 dye=texture(tex,(i+.5)/size).rgb; col=(vec3(.115,.095,.17)+dye*.16)*(.6+.4*warp); gl_FragColor=vec4(far_(col*light,vW),1.); return; }
  vec4 st=texture(tex,(i+.5)/size); bool on=st.a>.5&&!edge; vec3 dye=edge?mix(CORAL,vec3(.48,.24,1.),step(mod(i.y,4.),1.5))*step(abs(c.x-size.x*.5),size.x*.5+2.):on?st.rgb:vec3(0.);
  vec4 fa=textureLod(tex,c/size,max(0.,log2(max(w.x,w.y)))); vec3 flat_=edge?dye:fa.rgb*fa.a+vec3(.03,.026,.045);
  float belly=sqrt(max(0.,1.-f.y*f.y*2.6)), in_=smoothstep(1.,.86,max(abs(f.x)*2.04,abs(f.y)*2.2)), twist=.8+.2*sin((f.x+f.y*.9)*18.), relief=belly*twist*in_;
  vec3 ground=vec3(.115,.095,.16)*warp*(.7+.3*sin(f.y*6.28))*.62+vec3(.018,.015,.028); vec3 fine=on||edge&&dye.r>0.?mix(ground,dye*belly*twist,in_):ground; col=mix(flat_,fine,lod)*light; col+=dye*sheen*.45*mix(.6,relief,lod);
  float line=exp(-done*1.1)*step(wove,.9995); col+=vec3(1.,.9,.65)*line*(.5+.5*belly);
  if(hid>.01) col+=vec3(1.,.85,.6)*exp(-(vC.y-hid)*.8)*.4*(.5+.5*belly);
  if(id<fresh&&!edge) col=mix(col,dye*1.5+.35,flash);
  // yours. Its light runs along the threads, because that's how a cloth is made
  vec2 o=c-me-.5, d=o*vec2(${(CX / CELL).toFixed(4)},${(CY / CELL).toFixed(4)}); float r=length(d), beat=.5+.5*sin(time*2.6); if(me.x>=0.){ float own=step(max(abs(o.x),abs(o.y)),.5); float lum=dot(col,vec3(.35,.5,.15))+.12; float halo=exp(-r*r/9.)*.75+exp(-r/5.)*.55, cross_=exp(-abs(d.y)*1.5)*exp(-abs(d.x)/15.)+exp(-abs(d.x)*1.5)*exp(-abs(d.y)/12.); float lit=clamp(glow*(halo*(.62+.25*beat)+cross_*.8),0.,.86); col*=1.-spot*glow*(1.-exp(-r*r/70.)); col=mix(col,PINK*(.32+lum*.95),lit); 
    for(int k=0;k<2;k++){ float ph=fract(time*.26+float(k)*.5), wave=ph*58.; col+=(PINK*1.3+.06)*(lum*2.2+.34)*call*exp(-pow((r-wave)/(1.1+ph*1.5),2.))*(1.-ph)*1.5; } float near_=call*(1.-glow)*(.7+.3*beat); col=mix(col,PINK*1.25,clamp(near_*(exp(-r*r/3.2)*1.1+exp(-abs(d.y)*2.6)*exp(-abs(d.x)/9.)*.5+exp(-abs(d.x)*2.6)*exp(-abs(d.y)/9.)*.5),0.,.95)); float hide=mix(.55,1.,max(glow,call)); float rim=step(.34,max(abs(o.x),abs(o.y))); vec3 mine=mix(PINK,vec3(1.,.80,.92),glow*(.45+.25*beat)*belly)*(1.05+.7*beat*glow)*mix(1.,.65+.5*relief,lod); mine=mix(mine,vec3(1.45),rim*glow*lod); col=mix(col,mine,own*hide*step(.001,glow+call)); }
  if(i==hot) col=mix(col,vec3(1.),.75);
  gl_FragColor=vec4(far_(col,vW),1.); }` });
    s.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 220, 130).translate(.5, .5, 0), s.mat); s.mesh.frustumCulled = false; s.mesh.visible = false; scene.add(s.mesh) }
  get width() { return (this.cols + MARGIN * 2) * CX } get height() { return (this.rows + FRINGE + 1.6) * CY } get tall() { return this.rows * CY }
  // blocks, the newest first. `cols` stitches across, `rows` down. The figure says where a stitch may be, just as on the loom: the rest is ground
  fill(blocks, cols, rows, from = 78) { const s = this, N = cols * rows; if (cols !== s.cols || rows !== s.rows) { s.cols = cols; s.rows = rows; s.u.size.value.set(cols, rows); s.u.tex.value?.dispose(); s.px = new Uint8Array(N * 4); const t = s.u.tex.value = new THREE.DataTexture(s.px, cols, rows, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.NearestMipmapLinearFilter; t.magFilter = THREE.NearestFilter }
    s.px.fill(0); s.cell = new Array(N).fill(null); const at = [], wish = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const f = figure(c - Math.floor(cols / 2), r + from); if (f) { at.push(r * cols + c); wish.push(f[0] * 100 + f[1]) } }
    let k = 0; s.blocks = 0; s.first = 0; for (const b of blocks) { if (k >= at.length) break; const m = Math.min(b.tx.length, at.length - k), cells = []; for (let j = 0; j < m; j++) cells.push([wish[k + j], at[k + j]]); cells.sort((a, z) => a[0] - z[0]); const tx = []; for (let j = 0; j < m; j++) tx.push([ORDER.indexOf(kindOfAct(b.tx[j][0])), j]); tx.sort((a, z) => a[0] - z[0] || worth(b.tx[z[1]]) - worth(b.tx[a[1]]));
      cells.forEach(([, g], j) => { const i = tx[j][1], ink = INK[ORDER[tx[j][0]]]; s.cell[g] = { b, i, t: b.tx[i] }; s.px.set([ink[0] * 255, ink[1] * 255, ink[2] * 255, 255], g * 4) }); k += m; if (!s.blocks++) s.first = at[k - 1] + 1 } s.n = k; s.u.tex.value.needsUpdate = true; return k }
  // how many stitches a cloth of this size has
  static room(cols, rows, from = 78) { let n = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (figure(c - Math.floor(cols / 2), r + from)) n++; return n }
  any() { const s = this; for (;;) { const k = Math.floor(Math.random() * s.cell.length); if (s.cell[k]) return k } }
  find(b, i) { return this.cell.findIndex(c => c && c.b === b && c.i === i) }
  mark(k) { this.mine = k; k < 0 ? this.u.me.value.set(-99, -99) : this.u.me.value.set(k % this.cols, Math.floor(k / this.cols)) }
  where(k, out = new THREE.Vector3()) { const s = this; return out.set((k % s.cols + .5 - s.cols / 2) * CX + s.at[0], (s.rows / 2 - Math.floor(k / s.cols) - .5) * CY + s.at[1], s.at[2] + .5) }
  pick(ray) { const s = this, t = (s.at[2] - ray.origin.z) / ray.direction.z; if (!(t > 0)) return -1; const c = Math.floor((ray.origin.x + ray.direction.x * t - s.at[0]) / CX + s.cols / 2), r = Math.floor(s.rows / 2 - (ray.origin.y + ray.direction.y * t - s.at[1]) / CY); if (c < 0 || r < 0 || c >= s.cols || r >= s.rows) return -1; for (const d of [0, 1, -1, 2, -2, 3, -3]) if (c + d >= 0 && c + d < s.cols && s.cell[r * s.cols + c + d]) return r * s.cols + c + d; return -1 } }
const worth = t => t[1] || t[2] * 1500;
