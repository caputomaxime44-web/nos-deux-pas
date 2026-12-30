// Le petit plus de rendu : reflets de studio (décor lumineux tout doux) et ombres de contact dans les creux.
import * as THREE from '../../vendor/three.module.min.js';

let studio = null;
/** un ciel de studio photo : haut clair, bas rosé, deux grands panneaux de lumière */
export function reflets(r) {
  if (studio) return studio.texture;
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), p = g.attributes.position, c = new Float32Array(p.count * 3), haut = new THREE.Color('#e9f4ff'), mi = new THREE.Color('#ffe9dc'), bas = new THREE.Color('#d9b9dd'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; y > 0 ? k.lerpColors(mi, haut, Math.min(1, y * 1.6)) : k.lerpColors(mi, bas, Math.min(1, -y * 1.8)); k.toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panneau = (x, y, z, w, h, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f, f, f * .96), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panneau(-5, 5.5, 4, 4.5, 3.2, 5); panneau(6, 4, 2.5, 2.2, 4, 3.2); panneau(0, 3, -7, 7, 1.6, 2.2);
  const e = new THREE.PMREMGenerator(r); studio = e.fromScene(s, .03); e.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return studio.texture;
}
/** le contexte 3D a été perdu puis rendu : tout est à refaire */
export const oublier = () => { studio = null; };

const TRI = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const CALCUL = `precision highp float;varying vec2 u;uniform highp sampler2D prof;uniform vec2 px;uniform mat4 inv;uniform float ray,ech,persp;
vec3 pos(vec2 q){float d=texture2D(prof,q).x;vec4 p=inv*vec4(vec3(q,d)*2.-1.,1.);return p.xyz/p.w;}
void main(){float d0=texture2D(prof,u).x;if(d0>=.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=pos(u),a=pos(u+vec2(px.x,0.))-p,b=p-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-p,e=p-pos(u-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 vec2 g=floor(gl_FragCoord.xy);float r0=mod(g.x*1.+mod(g.y,4.)*2.+floor(mod(g.y,4.)*.5)*3.,4.)*4.+mod(g.y+g.x*2.,4.),an=(r0+.5)/16.*6.2832,o=0.;
 float R=clamp(ech*ray/(persp>.5?-p.z:1.),3.*px.y,.14);
 for(int i=0;i<10;i++){float f=(float(i)+fract(r0*.618+.35))/10.,t=an+float(i)*2.39996;vec2 q=u+vec2(cos(t)*px.x/px.y,sin(t))*R*sqrt(f);
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=pos(q)-p;float l=dot(v,v),k=max(0.,dot(v,n)-.012*ray-.0009*abs(p.z))/sqrt(l+1e-5);o+=k*max(0.,1.-l/(ray*ray*1.7));}
 gl_FragColor=vec4(clamp(1.-o/10.*2.1,0.,1.),0.,0.,1.);}`;
const FLOU = `precision highp float;varying vec2 u;uniform sampler2D ao;uniform highp sampler2D prof;uniform vec2 px;uniform float n,f,persp;
float z(vec2 q){float d=texture2D(prof,q).x;return persp>.5?n*f/(f-d*(f-n)):n+d*(f-n);}
void main(){float c=z(u),s=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=u+(vec2(float(i),float(j))-1.5)*px;float k=max(.02,1.-abs(z(q)-c)/(.03*c+.02));s+=texture2D(ao,q).x*k;w+=k;}gl_FragColor=vec4(s/w,0.,0.,1.);}`;
// une ombre violette et chaude, jamais grise
const POSE = 'precision mediump float;varying vec2 u;uniform sampler2D ao;uniform float force;void main(){float a=1.-texture2D(ao,u).x;gl_FragColor=vec4(1.-a*force*vec3(.5,.78,.62),1.);}';

export class Creux {
  constructor(r) {
    this.r = r; const T = THREE, t = (o) => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o });
    this.a = t({ depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.a.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.b = t(); this.c = t();
    this.plat = new T.MeshBasicMaterial({ colorWrite: false }); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); this.q = new T.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const m = (fragmentShader, uniforms, o) => new T.ShaderMaterial({ vertexShader: TRI, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o }), px = { value: new T.Vector2() }, prof = { value: this.a.depthTexture }, persp = { value: 1 };
    this.m1 = m(CALCUL, { prof, px, persp, inv: { value: new T.Matrix4() }, ray: { value: .35 }, ech: { value: 1 } }); this.m2 = m(FLOU, { prof, px, persp, ao: { value: this.b.texture }, n: { value: .1 }, f: { value: 50 } });
    this.m3 = m(POSE, { ao: { value: this.c.texture }, force: { value: .8 } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    this.taille = new T.Vector2(); this.L = [];
  }
  passe(m, cible) { this.q.material = m; this.r.setRenderTarget(cible); this.r.render(this.sc, this.cam); }
  /** à appeler juste après le rendu normal : les creux s'assombrissent par-dessus */
  rendre(scene, camera, { ray = .28, force = .78 } = {}) {
    const r = this.r, S = r.getDrawingBufferSize(this.taille), w = Math.max(2, Math.round(S.x / 2)), h = Math.max(2, Math.round(S.y / 2)), clair = r.autoClear, om = r.shadowMap.autoUpdate, ma = scene.matrixWorldAutoUpdate, fond = scene.background, L = this.L;
    if (this.a.width !== w || this.a.height !== h) for (const t of [this.a, this.b, this.c]) t.setSize(w, h);
    // la vitre, les étincelles, les ombres peintes et le ciel ne creusent rien
    L.length = 0; scene.traverseVisible((o) => { const m = o.material; if (m && (o.isSprite || o.isPoints || o.isLine || m.transparent || m.depthWrite === false || o.userData.sansCreux)) L.push(o); }); const C = L.map((o) => o.layers.mask); for (const o of L) o.layers.mask = 0;
    try {
      scene.matrixWorldAutoUpdate = false; r.shadowMap.autoUpdate = false; scene.overrideMaterial = this.plat; scene.background = null; r.autoClear = true; r.setRenderTarget(this.a); r.render(scene, camera);
      const P = camera.projectionMatrix.elements, p = camera.isPerspectiveCamera ? 1 : 0, u = this.m1.uniforms; u.px.value.set(1 / w, 1 / h); u.persp.value = p; u.inv.value.copy(camera.projectionMatrixInverse); u.ray.value = ray; u.ech.value = P[5] / 2; this.m2.uniforms.n.value = camera.near; this.m2.uniforms.f.value = camera.far; this.m3.uniforms.force.value = force;
      scene.overrideMaterial = null; this.passe(this.m1, this.b); this.passe(this.m2, this.c); r.autoClear = false; this.passe(this.m3, null);
    } finally { L.forEach((o, i) => { o.layers.mask = C[i]; }); scene.overrideMaterial = null; scene.background = fond; scene.matrixWorldAutoUpdate = ma; r.shadowMap.autoUpdate = om; r.autoClear = clair; r.setRenderTarget(null); }
  }
}
