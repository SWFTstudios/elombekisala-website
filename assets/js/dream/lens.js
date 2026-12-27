// The camera and the sky. Each frame: sky and cloud sea, the world in HDR, then a lens pass with
// contact shading, depth of field, bloom and motion blur.
// Motion blur follows the 180 degree shutter rule: the shutter is open for half of a 24 fps frame,
// 1/48 s, so a point smears by exactly the distance it travels on screen in 1/48 s.
import * as THREE from 'three';
import { NOISE, LITE, movers } from './kit.js';
export const SHUTTER = 1 / 48;

const SKY = `precision highp float; uniform sampler3D uN; uniform vec3 uCam,uSun,cZen,cHor,cLit,cShade,cSun; uniform float uT,uStars; uniform int uSteps; varying vec3 vD;
float n3(vec3 p){return texture(uN,p/64.).r;}
float dens(vec3 p){float h=(p.y+32.)/19.;vec3 q=p+vec3(uT*.35,0.,uT*.1);float s=n3(q*.055)*.52+n3(q*vec3(.13,.16,.13)+9.)*.3+n3(q*.36+4.)*.13+n3(q*.9)*.05;return clamp((s-.36-h*.34)*7.,0.,1.);}
void main(){vec3 d=normalize(vD);float up=max(d.y,0.),sd=max(dot(d,uSun),0.);
vec3 hz=mix(cHor,cSun,.45*pow(sd,5.));
vec3 c=mix(hz,cZen,1.-exp(-up*6.5));
c+=cSun*(pow(sd,900.)*9.+pow(sd,60.)*.55+pow(sd,9.)*.16)*step(-.02,d.y);
if(d.y>.015){vec2 q=d.xz/(d.y+.12);float s=n3(vec3(q.x*2.2+uT*.01,q.y*7.,3.))*.6+n3(vec3(q.x*6.,q.y*17.,8.))*.4;c=mix(c,mix(cLit,cSun,.3*sd),smoothstep(.5,.85,s)*.5*smoothstep(.015,.16,d.y));
vec3 g=floor(d*170.);float st=fract(sin(dot(g,vec3(12.98,78.23,37.71)))*43758.54);c+=uStars*step(.9965,st)*smoothstep(.05,.5,d.y)*(.4+st);}
if(d.y<-.008){float t0=max(0.,(-13.-uCam.y)/d.y),t1=(-32.-uCam.y)/d.y;t1=min(t1,t0+130.);float n=float(uSteps),dt=(t1-t0)/n,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),T=1.;vec3 acc=vec3(0.);
for(int i=0;i<40;i++){if(i>=uSteps||T<.03)break;vec3 p=uCam+d*(t0+dt*(float(i)+j));float a=dens(p);if(a>.01){float l=exp(-(dens(p+uSun*2.2)*1.3+dens(p+uSun*5.5)*1.2)),h=clamp((p.y+32.)/19.,0.,1.);vec3 col=mix(cShade,cLit,clamp(l*.85+h*.25,0.,1.))+cSun*l*pow(sd,3.)*.35;float k=1.-exp(-a*dt*.42);acc+=T*k*col;T*=1.-k;}}
vec3 sea=acc+T*cShade*.72;c=mix(sea,hz+cSun*(pow(sd,60.)*.55+pow(sd,9.)*.16),1.-exp(-max(0.,t0-35.)*.0075));}
gl_FragColor=vec4(max(c,0.),1.);}`;
export class Sky {
  constructor() {
    const v = () => ({ value: new THREE.Vector3() }), c = () => ({ value: new THREE.Color() });
    this.u = { uN: { value: NOISE }, uCam: v(), uSun: v(), cZen: c(), cHor: c(), cLit: c(), cShade: c(), cSun: c(), uT: { value: 0 }, uStars: { value: 0 }, uSteps: { value: LITE ? 13 : 22 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD;void main(){vD=mat3(modelMatrix)*position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}', fragmentShader: SKY })); this.dome.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.dome);
  }
}

const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const VS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}';
const pass = (fs, u, extra = {}) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 vUv;' + fs, depthTest: false, depthWrite: false, ...extra })); m.frustumCulled = false; return m; };
const tex = v => ({ value: v || null });

export class Lens {
  constructor(renderer, world, camera) {
    Object.assign(this, { renderer, world, camera, sky: new Sky(), blur: true, fresh: true, scale: 1, rich: true, prevVP: new THREE.Matrix4(), VP: new THREE.Matrix4(), focus: 50, aperture: 0 });
    const half = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.skyRT = new THREE.WebGLRenderTarget(4, 4, half); this.vel = new THREE.WebGLRenderTarget(4, 4, { ...half, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.mip = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(4, 4, half)); this.up = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, half));
    this.back = pass('uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);}', { t: tex(this.skyRT.texture) }); this.back.renderOrder = -1e4; world.add(this.back);
    this.velMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { prevM: { value: new THREE.Matrix4() }, prevVP: { value: this.prevVP }, VP: { value: this.VP }, tD: tex(this.main.depthTexture), res: { value: new THREE.Vector2() } }, vertexShader: 'uniform mat4 prevM,prevVP,VP;varying vec4 a,b;void main(){a=VP*modelMatrix*vec4(position,1.);b=prevVP*prevM*vec4(position,1.);gl_Position=a;}', fragmentShader: 'precision highp float;varying vec4 a,b;uniform sampler2D tD;uniform vec2 res;void main(){if(gl_FragCoord.z>texture2D(tD,gl_FragCoord.xy/res).r+.0004)discard;gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,0.,1.);}' });
    this.black = new THREE.Color(0, 0, 0);
    this.pAO = pass(`uniform sampler2D tD;uniform mat4 iP;uniform vec2 px;uniform float R;uniform int N;
vec3 vp(vec2 u){vec4 q=iP*vec4(u*2.-1.,texture2D(tD,u).r*2.-1.,1.);return q.xyz/q.w;}
void main(){if(texture2D(tD,vUv).r>=1.){gl_FragColor=vec4(1.);return;}vec3 p=vp(vUv),x1=vp(vUv+vec2(px.x,0.))-p,x0=p-vp(vUv-vec2(px.x,0.)),y1=vp(vUv+vec2(0.,px.y))-p,y0=p-vp(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(x1.z)<abs(x0.z)?x1:x0,abs(y1.z)<abs(y0.z)?y1:y0));
float a=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),o=0.,r=min(.09,R/-p.z);for(int i=0;i<16;i++){if(i>=N)break;float k=(float(i)+.6)/float(N);vec2 u=vUv+vec2(cos(a),sin(a)*px.y/px.x)*r*k;a+=2.4;vec3 d=vp(u)-p;float l=length(d);o+=max(0.,dot(n,d)/(l+.001)-.12)*smoothstep(R*2.2,R*.4,l);}
gl_FragColor=vec4(clamp(1.-o*2.1/float(N),0.,1.));}`, { tD: tex(this.main.depthTexture), iP: { value: camera.projectionMatrixInverse }, px: { value: new THREE.Vector2() }, R: { value: 1 }, N: { value: LITE ? 7 : 13 } });
    this.pDown = pass('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vUv).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=texture2D(t,vUv+o*px).rgb;}gl_FragColor=vec4(min(c/8.,vec3(24.)),1.);}', { t: tex(), px: { value: new THREE.Vector2() } });
    this.pUp = pass('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(t,vUv+px*vec2(-2.,0.)).rgb+texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,-2.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb;c+=2.*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb);gl_FragColor=vec4(mix(texture2D(b,vUv).rgb,c/12.,k),1.);}', { t: tex(), b: tex(), px: { value: new THREE.Vector2() }, k: { value: .6 } });
    this.pOut = pass(`uniform sampler2D tC,tD,tV,tA,tB,tS;uniform mat4 iVP,prevVP;uniform vec3 cam;uniform vec2 res;uniform float sh,focus,ap,near,far,expo,seed,grain,ao;uniform int N;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vel(vec2 u){vec4 o=texture2D(tV,u);if(o.a>.5)return o.xy;float z=texture2D(tD,u).r;vec4 w=iVP*vec4(u*2.-1.,z*2.-1.,1.);vec3 p=w.xyz/w.w;if(z>=1.){vec3 d=normalize(p-cam);p=cam+d*(d.y<-.02?min(400.,(-20.-cam.y)/d.y):400.);}vec4 q=prevVP*vec4(p,1.);return u-(q.xy/q.w*.5+.5);}
vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.432951)+.238081;x=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
float line(float z){return near*far/(far-z*(far-near));}
void main(){float j=ign(gl_FragCoord.xy+seed*7.);vec2 v=vec2(0.);
if(sh>0.){v=vel(vUv);vec2 r=vec2(res.y/res.x,1.)*.016;for(int i=0;i<4;i++){float a=1.57*(float(i)+j);vec2 q=vel(vUv+vec2(cos(a),sin(a))*r);if(dot(q,q)>dot(v,v)*1.3)v=q;}v*=sh;float l=length(v);v*=min(1.,.11/max(l,1e-5));}
float z=line(texture2D(tD,vUv).r),coc=clamp((abs(z-focus)/z-.1)*ap,0.,1.);
vec3 c=vec3(0.);float n=1.;if(length(v*res)>.7){n=float(N);for(int i=0;i<24;i++){if(i>=N)break;c+=min(texture2D(tC,vUv+v*((float(i)+j)/n-.5)).rgb,vec3(20.));}}else c=min(texture2D(tC,vUv).rgb,vec3(20.));c/=n;
vec3 sf=texture2D(tS,vUv+v*(j-.5)*.5).rgb;c=mix(c,sf,smoothstep(0.,.9,coc));
vec2 h=2./res;float a=(texture2D(tA,vUv+h*vec2(1.,.5)).r+texture2D(tA,vUv+h*vec2(-.5,1.)).r+texture2D(tA,vUv+h*vec2(-1.,-.5)).r+texture2D(tA,vUv+h*vec2(.5,-1.)).r)*.25;c*=mix(vec3(1.),vec3(a,a*.98+.02,a*.95+.05),ao*(1.-coc*.7));
c=mix(c,texture2D(tB,vUv).rgb,.13);vec2 q=vUv-.5;c*=expo*(1.-dot(q,q)*.62);c=aces(c);c=mix(c,c*c*(3.-2.*c),.22);
c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(.41667))-.055,step(.0031308,c));vec3 gr=fract(vec3(gl_FragCoord.xy,seed*3.7)*.1031);gr+=dot(gr,gr.zyx+31.32);c+=(fract((gr.x+gr.y)*gr.z)-.5)*grain;gl_FragColor=vec4(c,1.);}`,
      { tC: tex(this.main.texture), tD: tex(this.main.depthTexture), tV: tex(this.vel.texture), tA: tex(this.ao.texture), tB: tex(this.up[0].texture), tS: tex(this.up[0].texture), iVP: { value: new THREE.Matrix4() }, prevVP: { value: this.prevVP }, cam: { value: new THREE.Vector3() }, res: { value: new THREE.Vector2() }, sh: { value: 0 }, focus: { value: 50 }, ap: { value: 0 }, near: { value: 1 }, far: { value: 1 }, expo: { value: 1 }, seed: { value: 0 }, grain: { value: .028 }, ao: { value: 1 }, N: { value: LITE ? 9 : 16 } });
    this.stage = new THREE.Scene(); this.flat = new THREE.Camera();
    for (const m of movers) m.onBeforeRender = (r, s, c, g, mat) => { if (mat === this.velMat) { mat.uniforms.prevM.value.copy(m.userData.prev); mat.uniformsNeedUpdate = true; } };
    this.pm = new THREE.PMREMGenerator(renderer);
  }
  size(w, h, dpr) {
    this.W = w; this.H = h; this.dpr = dpr; const r = dpr * this.scale, W = max2(w * r), H = max2(h * r); this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false);
    this.main.setSize(W, H); this.vel.setSize(W >> 1, H >> 1); this.ao.setSize(W >> 1, H >> 1); this.skyRT.setSize(max2(W * (LITE ? .4 : .5)), max2(H * (LITE ? .4 : .5)));
    this.mip.forEach((m, i) => m.setSize(max2(W >> i + 1), max2(H >> i + 1))); this.up.forEach((m, i) => m.setSize(max2(W >> i + 1), max2(H >> i + 1)));
    this.pOut.material.uniforms.res.value.set(W, H); this.velMat.uniforms.res.value.set(W >> 1, H >> 1); this.pAO.material.uniforms.px.value.set(1 / W, 1 / H); this.fresh = true;
  }
  light(q) { // sky colours for a mood, and the reflections that come from them
    const u = this.sky.u; for (const k of ['cZen', 'cHor', 'cLit', 'cShade', 'cSun']) u[k].value.set(q[k]); u.cSun.value.multiplyScalar(q.sunK); u.uStars.value = q.stars; u.uSun.value.set(...q.sunAt).normalize(); u.uCam.value.set(0, 12, 0);
    this.pOut.material.uniforms.expo.value = q.expo; const old = this.env; this.env = this.pm.fromScene(this.sky.scene, 0, .1, 300); this.world.environment = this.env.texture; old?.dispose();
  }
  draw(p, target) { this.stage.children.length = 0; this.stage.children.push(p); this.renderer.setRenderTarget(target); this.renderer.render(this.stage, this.flat); }
  render(dt, t) {
    const { renderer: r, camera: c, world: w } = this, u = this.pOut.material.uniforms; c.updateMatrixWorld(); w.updateMatrixWorld(); r.autoClear = true;
    this.VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (this.fresh) { this.prevVP.copy(this.VP); for (const m of movers) m.userData.prev.copy(m.matrixWorld); this.fresh = false; }
    this.sky.u.uCam.value.copy(c.position); this.sky.u.uT.value = t; r.setRenderTarget(this.skyRT); r.render(this.sky.scene, c);
    r.setRenderTarget(this.main); r.render(w, c);
    const sh = this.blur ? SHUTTER / Math.max(dt, 1 / 240) : 0; u.sh.value = Math.min(sh, 5);
    if (sh) { const m = c.layers.mask; c.layers.set(1); w.overrideMaterial = this.velMat; const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(this.black, 0); r.setRenderTarget(this.vel); r.render(w, c); r.shadowMap.autoUpdate = auto; w.overrideMaterial = null; c.layers.mask = m; }
    if (this.rich) this.draw(this.pAO, this.ao); u.ao.value = this.rich ? 1 : 0;
    let s = this.main; for (const m of this.mip) { this.pDown.material.uniforms.t.value = s.texture; this.pDown.material.uniforms.px.value.set(1 / s.width, 1 / s.height); this.draw(this.pDown, m); s = m; }
    for (let i = 3; i >= 0; i--) { const q = this.pUp.material.uniforms; q.t.value = s.texture; q.b.value = this.mip[i].texture; q.px.value.set(.6 / s.width, .6 / s.height); q.k.value = i ? .62 : .5; this.draw(this.pUp, this.up[i]); s = this.up[i]; }
    u.tB.value = this.up[1].texture; u.tS.value = this.up[0].texture;
    u.iVP.value.copy(this.VP).invert(); u.cam.value.copy(c.position); u.near.value = c.near; u.far.value = c.far; u.focus.value = this.focus; u.ap.value = this.aperture; u.seed.value = t * 60 % 61 | 0;
    this.draw(this.pOut, null); this.prevVP.copy(this.VP); for (const m of movers) m.userData.prev.copy(m.matrixWorld);
  }
}
const max2 = v => Math.max(2, v | 0);
