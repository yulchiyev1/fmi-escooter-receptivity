// The 3D ride at the top of the page. Scrolling moves the rider and the camera through
// nine scenes; every value below is a list with one entry per scene, blended in between.
import * as T from "./vendor/three.module.min.js";

const ride = document.querySelector("#ride"), stage = ride.querySelector(".stage"), canvas = stage.querySelector("canvas");
const chapters = [...ride.querySelectorAll(".ch")], tags = {}, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
for (const e of stage.querySelectorAll("[data-tag]")) tags[e.dataset.tag] = e;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const V = (x, y, z) => new T.Vector3(x, y, z), C = h => new T.Color(h);

const SCENES = {
  //        hero  eyes  empty safe  scan  paths signal yield share
  riderZ:  [36,   8.6,  8.6,  8.6,  8.6,  8.6,  8.6,  -9,   -35],
  car:     [-60,  -8.6, -8.6, -7.4, -8.6, -8.6, -8.6, -8.6, 22],
  time:    [0,    .12,  1,    1,    1,    1,    1,    1,    2],
  sight:   [0,    1,    0,    0,    0,    0,    0,    0,    0],
  gone:    [0,    0,    1,    1,    1,    1,    1,    1,    1],
  safe:    [0,    0,    0,    1,    0,    0,    0,    0,    0],
  scan:    [0,    0,    0,    0,    1,    0,    0,    0,    0],
  paths:   [0,    0,    0,    0,    0,    1,    0,    0,    0],
  signal:  [0,    0,    0,    0,    0,    0,    1,    1,    0],
  look:    [0,    1,    1,    1,    1,    1,    .8,   .3,   0],
  fov:     [36,   25,   30,   34,   38,   34,   32,   34,   40],
  cam: [[.4,3.3,48.5],[7.6,2.55,13.6],[-.4,2.15,7.7],[15,9.5,20],[-19.5,5.8,4.2],[11,17,24],[11.2,4.1,13],[-17.4,5.7,9.2],[1.2,8.6,-7]],
  aim: [[-1.6,3.9,0],[-4.4,1.3,3.1],[-8.7,1.0,1.7],[0,.4,5],[3,.2,4.6],[-.5,0,3.4],[-1.9,.4,2.6],[-.6,.2,-2.4],[3.6,4.6,-62]]
};
const LAST = chapters.length - 1, PHONE = [3.4, .5, .4, 0, 1.4, -1.7, -1.5, 0, -1.4]; // sideways shift of the view on a narrow screen

/* ---------- light through the day: sunset, night, morning ---------- */
const DAY = {
  top: ["#3d4f86","#0b1330","#7fb0dc"], low: ["#ffb086","#26345c","#ffe3c4"], fog: ["#f0a98d","#1b2748","#e6e3da"],
  sky: ["#c9c3ea","#6f86c4","#d8ebff"], gnd: ["#b98c7a","#3a4468","#c9bfae"], hemi: [2.2,1.75,2.3], sun: ["#ffb27a","#9db8ff","#fff0d2"], power: [3.1,1.25,2.6],
  sea: ["#4b5f96","#0f1b3b","#5fa0b8"], glint: ["#ffd9ab","#9fb8ee","#fff3d8"], lamp: [.25,1,0], star: [0,1,0]
};
for (const k in DAY) if (typeof DAY[k][0] === "string") DAY[k] = DAY[k].map(C);
const tmp = C("#fff"), at = (k, t) => { const i = Math.min(1, Math.floor(t)), u = t - i, a = DAY[k][i], b = DAY[k][i + 1]; return a.isColor ? tmp.copy(a).lerp(b, u) : mix(a, b, u); };

/* ---------- materials: one small shader patch gives every surface the sensor view ---------- */
const U = { scan: { value: 0 }, wave: { value: 0 }, src: { value: V(0, 2, 0) }, time: { value: 0 } }, gone = { value: 0 }, zero = { value: 0 };
function patch(m, { dis = zero, tag } = {}) {
  const tagU = { value: tag ? C(tag) : C("#000") }, on = { value: tag ? 1 : 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uScan: U.scan, uWave: U.wave, uSrc: U.src, uDis: dis, uTag: tagU, uOn: on });
    s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
      #endif
      vW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = `varying vec3 vW; uniform float uScan, uWave, uDis, uOn; uniform vec3 uSrc, uTag;
      float hash3(vec3 p){ return fract(sin(dot(floor(p), vec3(12.98, 78.23, 37.71))) * 43758.5); }
      ` + s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        if (uDis > 0. && hash3(vW * 34.) < uDis) discard;`).replace("#include <dithering_fragment>", `#include <dithering_fragment>
        if (uScan > 0.) {
          vec3 d = vW - uSrc; float r = length(d), el = atan(d.y, length(d.xz)) * 62., az = atan(d.z, d.x) * 150.;
          float fe = fwidth(el), line = 1. - smoothstep(.16, .16 + fe * 1.1, abs(fract(el) - .5)); line = mix(line, .3, smoothstep(.5, 1.3, fe));
          float fa = min(fwidth(az), 1.), dot1 = mix(1. - smoothstep(.3, .3 + fa, abs(fract(az) - .5)), .6, smoothstep(.4, 1., fa));
          vec3 c = mix(vec3(.36, .92, .8), vec3(.2, .42, .85), smoothstep(6., 55., r)); c = mix(c, uTag, uOn);
          float seen = smoothstep(uWave, uWave - 1.5, r), front = smoothstep(2.2, 0., abs(r - uWave));
          vec3 cloud = vec3(.025, .045, .11) + c * line * dot1 * (1.15 - .55 * smoothstep(10., 90., r)) * seen + c * front * .5;
          cloud = mix(gl_FragColor.rgb * .55 + vec3(.0, .03, .06), cloud, smoothstep(2.7, 3.1, r));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, cloud, uScan); gl_FragColor.a = mix(gl_FragColor.a, 1., uScan * step(.5, gl_FragColor.a));
        }`);
  };
  m.customProgramCacheKey = () => "ride"; return m;
}
const mat = (color, o = {}, p) => patch(new T.MeshLambertMaterial({ color, ...o }), p);
const glow = (color, o = {}) => new T.MeshBasicMaterial({ color, fog: false, ...o });

/* ---------- shapes ---------- */
function rbox(w, h, d, r) {
  const e = 1e-4, s = new T.Shape(), a = w - 2 * r, b = h - 2 * r;
  s.absarc(e, e, e, -Math.PI / 2, -Math.PI, true); s.absarc(e, b - e, e, Math.PI, Math.PI / 2, true);
  s.absarc(a - e, b - e, e, Math.PI / 2, 0, true); s.absarc(a - e, e, e, 0, -Math.PI / 2, true);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: r - e, bevelThickness: r, curveSegments: 4 });
  g.center(); return g;
}
function mesh(g, m, x = 0, y = 0, z = 0, parent, shadow = true) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = shadow; parent?.add(o); return o; }
function rod(a, b, r, m, parent) {
  const d = b.clone().sub(a), o = mesh(new T.CapsuleGeometry(r, d.length(), 4, 10), m, 0, 0, 0, parent);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
}
function wedge(l, h, w, front, back, side) { // a box whose top is smaller: car cabins
  const g = new T.BoxGeometry(l, h, w).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) > 0 ? l / 2 - front : -l / 2 + back); p.setZ(i, p.getZ(i) * (1 - side)); }
  g.computeVertexNormals(); return g;
}
function many(g, m, list, o = {}) { // list of [x,y,z, sx,sy,sz, ry, color]
  const im = new T.InstancedMesh(g, m, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), up = V(0, 1, 0);
  list.forEach((a, i) => { im.setMatrixAt(i, M.compose(V(a[0], a[1], a[2]), Q.setFromAxisAngle(up, a[6] || 0), V(a[3] ?? 1, a[4] ?? 1, a[5] ?? 1))); if (a[7]) im.setColorAt(i, tmp.set(a[7])); });
  im.castShadow = o.cast ?? true; im.receiveShadow = o.receive ?? true; im.frustumCulled = false; scene.add(im); return im;
}

/* ---------- world ---------- */
const scene = new T.Scene(); scene.fog = new T.Fog("#fff", 60, 430);
const camera = new T.PerspectiveCamera(36, 1, .2, 1400);
const hemi = new T.HemisphereLight("#fff", "#fff", 1), sun = new T.DirectionalLight("#fff", 1); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160 });
const box = new T.BoxGeometry(1, 1, 1), quad = new T.PlaneGeometry(1, 1);
const hill = (x, z) => { const u = clamp((x - 26) / 70) * clamp((-z - 22) / 42) * clamp((118 + z) / 30); return 26 * ease(clamp(u * 1.5)) * (.82 + .18 * Math.sin(x * .09) * Math.cos(z * .11)); };

(() => { // ground, roads, crossings
  const land = mesh(new T.PlaneGeometry(900, 520).rotateX(-Math.PI / 2), mat("#dfe2d6"), 0, 0, 150, scene); land.castShadow = false;
  const road = mat("#8d979f"), flat = (x, y, z, w, d, m) => { const o = mesh(quad.clone().rotateX(-Math.PI / 2), m, x, y, z, scene); o.scale.set(w, 1, d); o.castShadow = false; return o; };
  flat(0, .02, 55, 10, 310, road); flat(0, .025, 0, 700, 10, road);
  const walk = mat("#cfccc4"), lawn = mat("#cdd8bb"), yard = mat("#e4e7dc");
  for (const [sx, sz, in1] of [[1, 1, lawn], [-1, 1, yard], [-1, -1, yard], [1, -1, yard]]) {
    const L = sz > 0 ? 200 : 88; mesh(box, walk, sx * 155, .08, sz * (5 + L / 2), scene).scale.set(300, .16, L); mesh(box, in1, sx * 157, .1, sz * (8 + L / 2), scene).scale.set(298, .16, L - 6);
  }
  const white = [], yellow = [];
  for (let i = 0; i < 9; i++) { const o = -4.2 + i * 1.05; white.push([o, .05, 7.1, .58, .02, 2.3], [o, .05, -7.1, .58, .02, 2.3], [7.1, .05, o, 2.3, .02, .58], [-7.1, .05, o, 2.3, .02, .58]); }
  for (let z = 12; z < 200; z += 5) yellow.push([0, .05, z, .16, .02, 3]); for (let z = -12; z > -92; z -= 5) yellow.push([0, .05, z, .16, .02, 3]);
  for (let x = 12; x < 220; x += 5) yellow.push([x, .05, 0, 3, .02, .16], [-x, .05, 0, 3, .02, .16]);
  many(box, mat("#fbfaf6"), white, { cast: false }); many(box, mat("#f2c230"), yellow, { cast: false });
})();

const soft = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.35, "rgba(255,255,255,.42)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
const lampMat = glow("#fff2c9"), poolMat = glow("#ffd890", { map: soft, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3 });
const litMat = glow("#ffd98a", { fog: true }), dimMat = mat("#7c93a6");
(() => { // houses, towers, hillside, trees, lamps
  const body = [], roof = [], lit = [], dim = [], trees = [], trunks = [], poles = [], heads = [], pools = [];
  const PASTEL = ["#f3c9b0","#f6efe2","#eccfd9","#d5e4c8","#f4e3ae","#c9dcea","#f0b79a","#bcd6d8"], TOWER = ["#eef0f0","#dfe6ec","#f4efe6","#d3dde6"];
  const house = (x, z, w, d, h, col, y = 0, step = 2.9) => {
    body.push([x, y + h / 2, z, w, h, d, 0, col]); roof.push([x, y + h + .12, z, w + .35, .24, d + .35, 0, "#fbf7ee"]);
    if (rnd() < .5) roof.push([x + w * .2, y + h + .7, z - d * .15, 1.3, 1.1, 1.3, 0, pick(["#5b86a8","#e9e4d8","#f2c230"])]);
    for (let fy = 1.7; fy < h - .8; fy += 3) for (const [ax, L, off] of [[0, w, d / 2], [1, w, -d / 2], [2, d, w / 2], [3, d, -w / 2]]) {
      const n = Math.max(1, Math.floor(L / step)); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * (L / n), s = Math.sign(off) * .03;
        (rnd() < .42 ? lit : dim).push(ax < 2 ? [x + o, y + fy, z + off + s, 1.15, 1.3, 1, ax ? Math.PI : 0] : [x + off + s, y + fy, z + o, 1.15, 1.3, 1, ax === 2 ? Math.PI / 2 : -Math.PI / 2]); }
    }
  };
  const tree = (x, z, s = 1, y = .15) => { trunks.push([x, y + .8 * s, z, .16 * s, 1.6 * s, .16 * s]); trees.push([x, y + 2.4 * s, z, 1.25 * s, 1.45 * s, 1.25 * s, rnd() * 6, pick(["#6fa06a","#84b27c","#5d9166"])], [x + .5 * s, y + 3.1 * s, z - .3 * s, .8 * s, .9 * s, .8 * s, rnd() * 6, "#93bd88"]); };
  for (let z = 15; z < 170; z += 11) for (let k = 0; k < 4; k++) house(-14 - k * 12 - rnd() * 1.5, z + rnd() * 1.5, 8.6, 8.4, 3.6 + Math.floor(rnd() * 3) * 3, pick(PASTEL));
  for (let z = -15; z > -88; z -= 12) for (let k = 0; k < 9; k++) { const far = k > 2 && z < -34; house(-15 - k * 13, z, far ? 9.5 : 9, far ? 9.5 : 8.6, far ? 22 + rnd() * 30 : 4 + Math.floor(rnd() * 4) * 3, pick(far ? TOWER : PASTEL)); }
  for (let z = -14; z > -24; z -= 11) for (let k = 0; k < 3; k++) house(14 + k * 11, z, 8, 8, 4 + Math.floor(rnd() * 2) * 3, pick(PASTEL));
  for (let z = -27; z > -112; z -= 6.4) for (let x = 17; x < 128; x += 6.6) { const X = x + rnd() * 1.6, y = hill(X, z); if (rnd() < .1 || (y < .4 && x > 40)) { if (y > .4) tree(X, z, 1.1, y); continue; } house(X, z, 4.9, 4.7, 3.2 + Math.floor(rnd() * 2) * 2.6 + 1.5, pick(PASTEL), y - 1.5, 2.3); }
  for (let z = 70; z < 170; z += 12) for (let k = 0; k < 4; k++) house(18 + k * 13, z, 9, 8.6, 5 + Math.floor(rnd() * 4) * 3, pick(PASTEL));
  for (let k = 0; k < 7; k++) house(52 + k * 13, 16 + (k % 2) * 3, 10, 9, 7 + rnd() * 16, pick(PASTEL));
  for (const [x, z, s] of [[14,17,1],[20,26,1.3],[27,14,1.2],[17,38,1.1],[24,50,1.4],[33,33,1.5],[12,58,1],[40,22,1.2],[31,58,1.3],[43,45,1.4]]) tree(x, z, s);
  for (let z = 14; z < 170; z += 13) { tree(-6.7, z + 5, .85); if (z > 45) { poles.push([6.5, 2.7, z, .09, 5.4, .09]); heads.push([5.9, 5.4, z, 1.3, .1, .26]); pools.push([4.2, .06, z, 9, 1, 9]); } }
  for (let z = -14; z > -86; z -= 13) { tree(6.8, z - 5, .85); poles.push([-6.5, 2.7, z, .09, 5.4, .09]); heads.push([-5.9, 5.4, z, 1.3, .1, .26]); pools.push([-4.2, .06, z, 9, 1, 9]); }
  for (let x = 16; x < 120; x += 15) { poles.push([-x, 2.7, -6.5, .09, 5.4, .09], [x, 2.7, -6.5, .09, 5.4, .09]); heads.push([-x, 5.4, -5.9, .26, .1, 1.3], [x, 5.4, -5.9, .26, .1, 1.3]); pools.push([-x, .06, -4, 9, 1, 9], [x, .06, -4, 9, 1, 9]); }
  many(box, mat("#fff"), body); many(box, mat("#fff"), roof); many(quad, litMat, lit, { cast: false, receive: false }); many(quad, dimMat, dim, { cast: false });
  many(new T.IcosahedronGeometry(1, 1), mat("#fff", { flatShading: true }), trees); many(box, mat("#7a6150"), trunks); many(box, mat("#4a5563"), poles); many(box, lampMat, heads, { cast: false });
  many(quad.clone().rotateX(-Math.PI / 2), poolMat, pools, { cast: false, receive: false });
  const g = new T.PlaneGeometry(130, 110, 44, 36).rotateX(-Math.PI / 2), p = g.attributes.position; // the hill itself
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 85, z = p.getZ(i) - 70; p.setY(i, hill(x, z) - .1); } g.computeVertexNormals();
  mesh(g, mat("#a9bf94", { flatShading: true }), 85, 0, -70, scene).castShadow = false;
})();

/* ---------- sky, sea, bridge ---------- */
const sky = mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: C("#000") }, low: { value: C("#000") }, sunC: { value: C("#000") }, sunD: { value: V(0, 0, -1) }, sc: U.scan, disc: { value: 1 } },
  vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `varying vec3 d; uniform vec3 top, low, sunC, sunD; uniform float sc, disc; void main(){ vec3 n = normalize(d); float h = clamp(n.y * 2.3, 0., 1.);
    vec3 c = mix(low, top, pow(h, .62)); float s = dot(n, normalize(sunD)); c += sunC * (pow(max(s, 0.), 26.) * .34 + pow(max(s, 0.), 220.) * .5) * disc; c = mix(c, sunC * 1.12 + .1, smoothstep(.99925, .9994, s) * disc);
    gl_FragColor = vec4(mix(c, vec3(.02, .035, .09), sc), 1.);
    #include <colorspace_fragment>
  }` }), 0, 0, 0, scene, false); sky.renderOrder = -2;
const sea = mesh(new T.PlaneGeometry(1300, 620, 130, 74).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: U.time, base: { value: C("#000") }, glint: { value: C("#000") }, fogC: { value: C("#000") }, sunD: sky.material.uniforms.sunD, sc: U.scan },
  vertexShader: `uniform float t; varying vec3 w; void main(){ vec3 p = position; vec4 q = modelMatrix * vec4(p, 1.); q.y += sin(q.x * .11 + t * .9) * .42 + sin(q.z * .17 - t * 1.1 + q.x * .05) * .38 + sin((q.x + q.z) * .31 + t * 1.7) * .16; w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  fragmentShader: `uniform vec3 base, glint, fogC, sunD; uniform float sc, t; varying vec3 w; void main(){ vec3 n = normalize(cross(dFdx(w), dFdy(w))); if (n.y < 0.) n = -n; vec3 v = normalize(cameraPosition - w), r = reflect(-v, n);
    float s = max(dot(r, normalize(sunD)), 0.), f = pow(1. - max(dot(n, v), 0.), 3.); vec3 c = base * (.8 + .5 * n.x + .25 * n.z) + glint * (pow(s, 90.) * 1.3 + pow(s, 9.) * .24) + fogC * f * .3;
    c = mix(c, fogC, smoothstep(150., 640., length(cameraPosition - w)) * .85); gl_FragColor = vec4(mix(c, vec3(.02, .035, .09), sc), 1.);
    #include <colorspace_fragment>
  }` }), 0, -1.2, -408, scene, false);
(() => { const o = mesh(box, mat("#ecdcb9"), 0, -.35, -96, scene); o.scale.set(900, .9, 9); o.castShadow = false; })();
const stars = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: "#dfe8ff", size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
{ const p = []; for (let i = 0; i < 700; i++) { const a = rnd() * 6.283, y = .06 + rnd() * .94, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850); } stars.geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3)); scene.add(stars); }
const bridgeLights = (() => { // a suspension bridge across the bay
  const g = new T.Group(), m = mat("#e8ecf2"), z = -250, L = [], hang = []; g.position.z = z; scene.add(g);
  mesh(box, m, 0, 15, 0, g, false).scale.set(620, 1.4, 9); mesh(box, m, 0, 11.4, 0, g, false).scale.set(620, .7, 9);
  const cable = x => { const a = Math.abs(x); return a < 84 ? 20 + 36 * (a / 84) ** 2 : Math.max(17, 56 - (a - 84) * .62); };
  for (const x of [-84, 84]) for (const s of [-1, 1]) mesh(box, m, x, 26, s * 4.6, g, false).scale.set(3.2, 62, 2);
  for (const x of [-84, 84]) for (const y of [24, 40, 56]) mesh(box, m, x, y, 0, g, false).scale.set(2.6, 2.4, 11);
  for (const s of [-1, 1]) { const pts = []; for (let x = -150; x <= 150; x += 6) { pts.push(V(x, cable(x), s * 4.6)); hang.push([x, (cable(x) + 15) / 2, z + s * 4.6, .22, cable(x) - 15, .22]); L.push(x, cable(x), s * 4.6); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 100, .5, 5), m, 0, 0, 0, g, false); }
  many(box, m, hang, { cast: false }); for (let x = -300; x <= 300; x += 9) L.push(x, 16.4, 5);
  const p = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(L, 3)), new T.PointsMaterial({ color: "#ffe2a0", size: 5, sizeAttenuation: false, map: soft, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); g.add(p); return p;
})();
const clouds = many(new T.IcosahedronGeometry(1, 1), mat("#fff", { flatShading: true, fog: false }), Array.from({ length: 26 }, (_, i) => { const k = Math.floor(i / 4); return [-330 + k * 118 + (i % 4) * 17, 88 + (k * 37) % 46 + (i % 2) * 5, -480, 19 - (i % 4) * 2.4, 6.4, 8, i]; }), { cast: false, receive: false });
const gulls = Array.from({ length: 6 }, (_, i) => { const g = new T.Group(), wing = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([0,0,-.16, 0,0,.2, 1.1,0,.12], 3)); wing.computeVertexNormals(); const m = new T.MeshBasicMaterial({ color: "#fff", side: T.DoubleSide }); g.a = mesh(wing, m, 0, 0, 0, g, false); g.b = mesh(wing, m, 0, 0, 0, g, false); g.b.scale.x = -1; g.k = i; g.scale.setScalar(1.15); scene.add(g); return g; });

/* ---------- people and vehicles ---------- */
const skin = "#f0c39c", mat0 = mat; const warm = (c, o, p) => mat0(c, { emissive: c, emissiveIntensity: .2, ...o }, p);
function head(parent, y, hair, o) { const g = new T.Group(); g.position.y = y; parent.add(g); mesh(new T.SphereGeometry(.15, 20, 16), warm(skin, {}, o), 0, 0, 0, g); for (const s of [-1, 1]) mesh(new T.SphereGeometry(.021, 8, 8), warm("#1d2329", {}, o), s * .055, .015, -.139, g, false); if (hair) { const h = mesh(new T.SphereGeometry(.163, 20, 12, 0, 6.3, 0, 1.75), warm(hair, {}, o), 0, .012, .016, g); h.rotation.x = .38; } return g; }
const rider = new T.Group(); scene.add(rider);
const riderHead = (() => {
  const o = { tag: "#ff7a2a" }, dark = warm("#20262c", {}, o), or = warm("#ee6a1f", {}, o), nv = warm("#2f3b57", {}, o), g = rider;
  mesh(rbox(.21, .075, .92, .03), dark, 0, .17, .02, g); for (const z of [-.5, .5]) { const w = mesh(new T.CylinderGeometry(.13, .13, .07, 20).rotateZ(Math.PI / 2), dark, 0, .13, z, g); mesh(new T.CylinderGeometry(.06, .06, .08, 12).rotateZ(Math.PI / 2), warm("#aab2ba", {}, o), 0, 0, 0, w, false); }
  rod(V(0, .2, -.49), V(0, 1.14, -.38), .035, dark, g); rod(V(-.3, 1.15, -.38), V(.3, 1.15, -.38), .026, dark, g); mesh(new T.SphereGeometry(.05, 12, 10), glow("#fff3c4"), 0, .98, -.45, g, false); mesh(box, glow("#ff4a36"), 0, .24, .5, g, false).scale.set(.12, .05, .03);
  rod(V(-.07, .28, -.1), V(-.1, .88, .08), .078, nv, g); rod(V(.07, .28, .24), V(.1, .88, .1), .078, nv, g); mesh(rbox(.12, .1, .27, .04), warm("#fbfaf6", {}, o), -.07, .25, -.14, g); mesh(rbox(.12, .1, .27, .04), warm("#fbfaf6", {}, o), .07, .25, .2, g);
  const t = mesh(rbox(.44, .62, .28, .11), or, 0, 1.2, .06, g); t.rotation.x = -.08; mesh(rbox(.33, .42, .2, .07), nv, 0, 1.24, .27, g);
  for (const s of [-1, 1]) { rod(V(s * .22, 1.42, .03), V(s * .33, 1.2, -.14), .062, or, g); rod(V(s * .33, 1.2, -.14), V(s * .25, 1.17, -.36), .055, or, g); mesh(new T.SphereGeometry(.052, 10, 8), warm(skin, {}, o), s * .25, 1.17, -.38, g); }
  const h = head(g, 1.7, null, o); mesh(new T.SphereGeometry(.19, 24, 14, 0, 6.3, 0, 1.62), warm("#ffcf33", {}, o), 0, .03, .015, h); mesh(rbox(.3, .035, .13, .015), warm("#ffcf33", {}, o), 0, .035, -.17, h); rod(V(-.15, .02, 0), V(-.06, -.15, -.05), .01, dark, h); rod(V(.15, .02, 0), V(.06, -.15, -.05), .01, dark, h); g.scale.setScalar(1.14); return h;
})();
function person(shirt, x, z) { const g = new T.Group(), o = { tag: "#7cc4ff" }; rod(V(-.09, .1, 0), V(-.09, .8, 0), .08, warm("#46536b", {}, o), g); rod(V(.09, .1, 0), V(.09, .8, 0), .08, warm("#46536b", {}, o), g); mesh(rbox(.44, .64, .27, .11), warm(shirt, {}, o), 0, 1.16, 0, g); for (const s of [-1, 1]) rod(V(s * .27, 1.36, 0), V(s * .3, .92, -.04), .058, warm(shirt, {}, o), g); head(g, 1.65, "#3a2a22", o); g.position.set(x, .16, z); g.scale.setScalar(1.1); scene.add(g); return g; }
const walker = person("#3f8f6b", 8.4, -8.6), waiter = person("#5b7fa3", 9.6, 15.4); waiter.rotation.y = 1.2;
const cyclist = (() => { const g = new T.Group(), o = { tag: "#7cc4ff" }, d = warm("#20262c", {}, o), b = warm("#1769aa", {}, o); for (const z of [-.55, .55]) mesh(new T.TorusGeometry(.33, .035, 8, 26).rotateY(Math.PI / 2), d, 0, .36, z, g); for (const [p, q] of [[[0,.36,.55],[0,.85,.2]],[[0,.85,.2],[0,.88,-.38]],[[0,.88,-.38],[0,.36,-.02]],[[0,.36,-.02],[0,.85,.2]],[[0,1,-.42],[0,.36,-.55]]]) rod(V(...p), V(...q), .028, b, g); rod(V(-.25, 1.03, -.42), V(.25, 1.03, -.42), .024, d, g);
  g.legs = [-1, 1].map(s => rod(V(s * .09, .45, -.05), V(s * .1, .98, .18), .075, warm("#46536b", {}, o), g)); const t = mesh(rbox(.4, .6, .26, .1), warm("#f2c230", {}, o), 0, 1.28, .05, g); t.rotation.x = -.42; for (const s of [-1, 1]) rod(V(s * .2, 1.42, -.08), V(s * .22, 1.06, -.4), .052, warm("#f2c230", {}, o), g); head(g, 1.72, "#2b2320", o).position.z = -.12; scene.add(g); return g; })();

const car = new T.Group(), driver = new T.Group(), carBody = new T.Group(); scene.add(car); car.add(carBody);
const strip = glow("#5be3c4"), beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 u; uniform float k; void main(){ float a = pow(1. - u.x, 1.7) * smoothstep(0., .34, u.y) * smoothstep(1., .66, u.y); gl_FragColor = vec4(1., .93, .7, a * k); }" });
let puck;
(() => {
  const o = { tag: "#dff4ff" }, white = mat("#fbfcfd", {}, o), dark = mat("#232c35", {}, o), blue = mat("#1769aa", {}, o), g = carBody;
  mesh(rbox(4.5, .62, 1.92, .2), white, 0, .62, 0, g); mesh(rbox(4.1, .3, 1.8, .1), dark, 0, .36, 0, g); mesh(rbox(1.3, .2, 1.72, .09), white, 1.42, .93, 0, g); mesh(rbox(.75, .2, 1.72, .09), white, -1.78, .93, 0, g);
  for (const s of [-1, 1]) mesh(box, blue, 0, .67, s * .965, g, false).scale.set(3.3, .075, .02);
  const glass = new T.MeshPhongMaterial({ color: "#a9cbe4", transparent: true, opacity: .2, shininess: 90, specular: "#ffffff", depthWrite: false }); const c = mesh(wedge(2.75, .74, 1.66, .72, .42, .17), glass, -.28, 1.29, 0, g, false); c.renderOrder = 3;
  mesh(rbox(1.66, .09, 1.42, .04), white, -.43, 1.68, 0, g);
  for (const s of [-1, 1]) { rod(V(1.08, .95, s * .81), V(.38, 1.65, s * .67), .034, white, g); rod(V(-1.64, .95, s * .81), V(-1.22, 1.65, s * .67), .05, white, g); rod(V(-.32, .95, s * .83), V(-.36, 1.65, s * .69), .034, white, g); mesh(rbox(.2, .14, .16, .05), white, .82, 1.06, s * .99, g); }
  for (const z of [-.4, .4]) { mesh(rbox(.5, .16, .5, .06), dark, -.12, .82, z, g); const b = mesh(rbox(.16, .66, .5, .07), dark, -.4, 1.13, z, g); b.rotation.z = .14; mesh(rbox(.12, .2, .28, .05), dark, -.47, 1.53, z, g); }
  mesh(rbox(.4, .14, 1.5, .05), dark, .78, .98, 0, g); const w = mesh(new T.TorusGeometry(.17, .022, 8, 26), dark, .42, 1.1, -.4, g); w.rotation.set(0, Math.PI / 2 - .35, 0);
  g.wheels = []; for (const x of [-1.42, 1.42]) for (const z of [-.9, .9]) { const w = new T.Group(); w.position.set(x, .36, z); mesh(new T.CylinderGeometry(.36, .36, .24, 26).rotateX(Math.PI / 2), dark, 0, 0, 0, w); mesh(new T.CylinderGeometry(.21, .21, .26, 5).rotateX(Math.PI / 2), mat("#c9d2d9", {}, o), 0, 0, 0, w, false); g.add(w); g.wheels.push(w); }
  for (const s of [-1, 1]) { mesh(rbox(.1, .13, .4, .045), glow("#fff6d8"), 2.22, .74, s * .68, g, false); mesh(rbox(.08, .1, .42, .035), glow("#ff4a36"), -2.23, .76, s * .66, g, false); const b = mesh(quad.clone().rotateX(-Math.PI / 2).translate(.5, 0, 0), beamMat, 2.25, .09, s * .62, g, false); b.scale.set(15, 1, 4.6); b.rotation.y = -s * .05; b.renderOrder = 2; }
  mesh(rbox(.05, .06, .86, .025), strip, 2.27, .74, 0, g, false);
  const base = mesh(new T.CylinderGeometry(.2, .24, .1, 24), dark, -.43, 1.77, 0, g); puck = mesh(new T.CylinderGeometry(.17, .17, .17, 24), dark, -.43, 1.9, 0, g); mesh(box, strip, .165, 0, 0, puck, false).scale.set(.02, .07, .12); puck.base = base;
  const d = { dis: gone }, green = warm("#4fae84", { emissiveIntensity: .45 }, d); g.add(driver); driver.position.set(-.1, -.11, -.4); driver.rotation.y = -Math.PI / 2; mesh(rbox(.42, .5, .25, .1), green, 0, 1.08, .04, driver); driver.head = head(driver, 1.46, "#2b2320", d); driver.head.traverse(m => { if (m.material) m.material.emissiveIntensity = .42; }); driver.scale.setScalar(1.06);
  for (const s of [-1, 1]) rod(V(s * .22, 1.22, 0), V(s * .16, 1.1, -.46), .05, green, driver); driver.arm = new T.Group(); driver.arm.position.set(.22, 1.2, -.05); rod(V(0, 0, 0), V(.08, .26, -.2), .045, green, driver.arm); mesh(new T.SphereGeometry(.062, 12, 10), warm(skin, { emissiveIntensity: .42 }, d), .09, .34, -.22, driver.arm); driver.add(driver.arm);
})();
const spot = new T.SpotLight("#ffeab8", 0, 38, .5, .7, 1.1); spot.position.set(2.2, .95, 0); spot.target.position.set(14, 0, 0); car.add(spot, spot.target);

const dust = (() => { const n = 900, p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * .5, .85 + rnd() * .85, (rnd() - .5) * .5], i * 3); k[i] = rnd(); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("k", new T.BufferAttribute(k, 1));
  const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { g: gone, px: { value: 1 } }, vertexShader: "attribute float k; uniform float g, px; varying float a; void main(){ float u = clamp((g - k * .55) / .45, 0., 1.); vec3 p = position; p.y += u * u * (1.6 + k * 1.8); p.x += sin(k * 40. + u * 5.) * u * .7 - u * .5; p.z += cos(k * 57. + u * 4.) * u * .7; a = sin(u * 3.1416); vec4 q = modelViewMatrix * vec4(p, 1.); gl_PointSize = px * (2.2 + 3.4 * k) / -q.z; gl_Position = projectionMatrix * q; }", fragmentShader: "varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(.45, .95, .82, a * .8 * smoothstep(.5, .1, d)); }" })); o.position.set(-.16, 0, -.4); o.frustumCulled = false; o.renderOrder = 4; carBody.add(o); return o; })();

/* ---------- things drawn on the road and in the air ---------- */
const beads = many(new T.SphereGeometry(1, 10, 8), glow("#5be3c4", { transparent: true }), Array.from({ length: 26 }, () => [0, 0, 0]), { cast: false, receive: false });
const rings = mesh(quad.clone().rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.time, k: { value: 0 } }, vertexShader: "varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 u; uniform float t, k; void main(){ float r = length(u); if (r > 1.) discard; float w = abs(fract(r * 3. - t * .42) - .5), e = fwidth(r * 3.); float a = (1. - smoothstep(.045, .045 + e, .5 - w)) * (1. - r) + (1. - r) * .2; gl_FragColor = vec4(1., .48, .16, a * k); }" }), 0, .07, 0, scene, false); rings.scale.set(17, 1, 17);
function ribbon(points, width, color) {
  const c = new T.CatmullRomCurve3(points.map(p => V(p[0], .075, p[1])), false, "centripetal"), n = 90, p = [], uv = [], ix = [], L = c.getLength();
  for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), t = c.getTangentAt(i / n), s = V(-t.z, 0, t.x).multiplyScalar(width / 2); p.push(q.x - s.x, q.y, q.z - s.z, q.x + s.x, q.y, q.z + s.z); uv.push(i / n * L, 0, i / n * L, 1); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  return mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: U.time, k: { value: 0 }, L: { value: L }, c: { value: C(color) } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 u; uniform float t, k, L; uniform vec3 c; void main(){ float x = u.x + abs(u.y - .5) * 1.5 - t * 3.2, f = fract(x / 1.9), e = fwidth(x / 1.9) * 1.4; float a = smoothstep(.0, e, f) * (1. - smoothstep(.52, .52 + e, f)); float reach = k * (L + 3.); a *= smoothstep(reach, reach - 3., u.x) * smoothstep(0., 1.2, u.x) * smoothstep(L, L - 5., u.x) * smoothstep(0., .07, u.y) * smoothstep(1., .93, u.y); gl_FragColor = vec4(c, a * .95);\n#include <colorspace_fragment>\n}" }), 0, 0, 0, scene, false);
}
const paths = [ribbon([[-6, 2.5], [4, 2.5], [20, 2.5], [38, 2.5]], 1.5, "#4aa6f0"), ribbon([[-6, 2.5], [-3.6, 2.9], [-2.6, 5], [-2.5, 12], [-2.5, 28]], 1.5, "#4aa6f0"), ribbon([[-6, 2.4], [-1, 2], [2, -1.2], [2.5, -7], [2.5, -30]], 1.5, "#4aa6f0")];
const goFirst = ribbon([[3.5, 7], [3.5, 0], [3.5, -8], [3.5, -15]], 2.6, "#5be3c4");
const hoop = (w, h, d, c) => { const o = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), new T.LineBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false })); scene.add(o); return o; };
const boxes = { you: hoop(1.1, 2.3, 1.7, "#ff8a3c"), person: hoop(.9, 2.1, .9, "#8fd0ff"), bicycle: hoop(1, 2.2, 2, "#8fd0ff"), waiter: hoop(.9, 2.1, .9, "#8fd0ff") };

/* ---------- run ---------- */
let renderer; try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch (e) { stage.classList.add("flat"); throw e; } // no WebGL: the flat drawing stays
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0, tall = false;
function size() { W = stage.clientWidth; H = stage.clientHeight; tall = W < 821; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; dust.material.uniforms.px.value = H * ratio / 40; }
new ResizeObserver(size).observe(stage); size();
let centers = [];
const measure = () => { const top = ride.getBoundingClientRect().top + scrollY; centers = chapters.map((c, i) => i ? c.offsetTop + c.offsetHeight / 2 - innerHeight / 2 : 0); measure.top = top; };
new ResizeObserver(measure).observe(ride); measure();
function where() { const y = scrollY - measure.top; if (y <= 0) return 0; for (let i = 0; i < LAST; i++) if (y < centers[i + 1]) return i + clamp((y - centers[i]) / (centers[i + 1] - centers[i])); return LAST; }
const val = (k, p) => { const i = Math.min(LAST - 1, Math.floor(p)), u = p - i, w = i ? clamp((u - .12) / .76) : u; return mix(SCENES[k][i], SCENES[k][i + 1], ease(w)); };
const vec = (k, p, out) => { const i = Math.min(LAST - 1, Math.floor(p)), u = p - i, w = ease(i ? clamp((u - .12) / .76) : u), a = SCENES[k][i], b = SCENES[k][i + 1]; return out.set(mix(a[0], b[0], w), mix(a[1], b[1], w), mix(a[2], b[2], w)); };
const carPath = new T.CatmullRomCurve3([V(-60, 0, 2.5), V(-30, 0, 2.5), V(-8.6, 0, 2.5), V(-3.4, 0, 2.2), V(.2, 0, -.8), V(1.4, 0, -7), V(1.3, 0, -14), V(1.2, 0, -24), V(1.2, 0, -33)]);
function placeCar(s) { if (s <= -8.6) { car.position.set(s, 0, 2.5); car.rotation.y = 0; return; } const u = clamp((s + 8.6) / 30.6), k = mix(.462, 1, u), q = carPath.getPointAt(k), t = carPath.getTangentAt(k); if (s < -7) { car.position.set(s, 0, 2.5); car.rotation.y = 0; } else { car.position.copy(q); car.rotation.y = Math.atan2(-t.z, t.x); } }
{ // find where on the curve the waiting place is, so the car leaves it without a jump
  let best = 0, bd = 9; for (let i = 0; i <= 400; i++) { const d = Math.abs(carPath.getPointAt(i / 400).x + 8.6); if (d < bd) { bd = d; best = i / 400; } }
  placeCar.k = best;
}
const mouse = { x: 0, y: 0, sx: 0, sy: 0 }; if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
const A = V(0, 0, 0), B = V(0, 0, 0), M4 = new T.Matrix4(), Qi = new T.Quaternion(), speedo = stage.querySelector("#speed");
let p = where(), now = 0, lastZ = null, kmh = 0, seen = true, slow = 0, frames = 0;
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) requestAnimationFrame(loop); }).observe(stage);
function tag(name, pos, show, dy = 0) { const e = tags[name]; if (!e) return; if (show < .03) { e.style.opacity = 0; return; } B.copy(pos).project(camera); e.style.opacity = B.z < 1 ? show : 0; e.style.transform = `translate(-50%,-50%) translate(${((B.x + 1) / 2 * W).toFixed(1)}px,${((1 - B.y) / 2 * H + dy).toFixed(1)}px)`; }

function draw(dt) {
  const t = now, g = k => val(k, p); U.time.value = t;
  const time = g("time"), scan = g("scan"), rz = g("riderZ"), cs = g("car"), go = clamp((p - 7.12) / .76);
  /* light */
  const sunD = V(mix(.09, -.45, clamp(time)), mix(.085, .5, clamp(time)) - .12 * clamp(time - 1), -1); if (time > 1) sunD.x = mix(-.45, .8, time - 1);
  const S = sky.material.uniforms, W1 = sea.material.uniforms; S.sunD.value.copy(sunD); S.top.value.copy(at("top", time)); S.low.value.copy(at("low", time)); S.sunC.value.copy(at("sun", time)); S.disc.value = mix(1, .55, clamp(time));
  W1.base.value.copy(at("sea", time)); W1.glint.value.copy(at("glint", time)); W1.fogC.value.copy(at("low", time)); scene.fog.color.copy(at("fog", time)).lerp(C("#050918"), scan); hemi.color.copy(at("sky", time)); hemi.groundColor.copy(at("gnd", time)); hemi.intensity = at("hemi", time); sun.color.copy(at("sun", time)); sun.intensity = at("power", time);
  const lamp = at("lamp", time); litMat.color.copy(tmp.set("#8ba2b5")).lerp(C("#ffd68a"), .25 + .75 * lamp).lerp(C("#060b1c"), scan); poolMat.opacity = .34 * lamp * (1 - scan); lampMat.color.set("#9aa3ab").lerp(C("#fff2c9"), lamp).lerp(C("#060b1c"), scan); stars.material.opacity = at("star", time) * (1 - scan); bridgeLights.material.opacity = lamp * (1 - scan); beamMat.uniforms.k.value = (.1 + .34 * lamp) * (1 - scan); spot.intensity = 42 * lamp * (1 - scan * .9);
  clouds.material.color.copy(at("low", time)).lerp(C("#ffffff"), .25); clouds.material.emissive.copy(at("low", time)); clouds.material.emissiveIntensity = mix(.75, .4, clamp(time)); clouds.position.x = Math.sin(t * .02) * 14; clouds.visible = scan < .5;
  /* rider */
  if (lastZ !== null && dt > 0) kmh += (Math.min(25, Math.abs(rz - lastZ) / dt * 3.6) - kmh) * Math.min(1, dt * 6); lastZ = rz; const mv = clamp(kmh / 14);
  rider.position.set(3.5, Math.abs(Math.sin(t * 9)) * .012 * mv + Math.sin(t * 1.8) * .006, rz); rider.rotation.z = Math.sin(t * 1.3) * .012 + Math.sin(rz * .5) * .03 * mv; rider.rotation.x = -.02 * mv; riderHead.rotation.y = g("look") * 1.12 + Math.sin(t * .7) * .05;
  /* car */
  if (cs <= -7.3 && p < 7.12) { car.position.set(cs, 0, 2.5); car.rotation.y = 0; } else if (p >= 7.12) { const k = mix(placeCar.k, 1, ease(go) ** 1.25), t1 = carPath.getTangentAt(k); car.position.copy(carPath.getPointAt(k)); car.rotation.y = Math.atan2(-t1.z, t1.x); }
  carBody.wheels.forEach(w => w.rotation.z = -(car.position.x - car.position.z) / .36); carBody.position.y = Math.sin(t * 2.2) * .004; puck.rotation.y = t * 9; puck.scale.setScalar(Math.max(.001, g("gone"))); puck.base.scale.copy(puck.scale); gone.value = clamp(g("gone") * 1.001); driver.visible = gone.value < 1; dust.visible = gone.value > 0 && gone.value < 1;
  const sg = g("signal"), sight = g("sight"); strip.color.set("#dfeaf0").lerp(C("#36ffd0"), Math.max(sg * (.72 + .28 * Math.sin(t * 5)), .15));
  driver.head.rotation.y = -.42 * sight; driver.arm.rotation.z = Math.sin(t * 7) * .3 * sight - (1 - sight) * .9;
  /* people */
  walker.position.x = 8.4 + Math.sin(t * .35) * 1.6; walker.rotation.y = Math.cos(t * .35) > 0 ? -Math.PI / 2 : Math.PI / 2; cyclist.position.set(16 + Math.sin(t * .25) * 2, .02, 3.9); cyclist.rotation.y = -Math.PI / 2; cyclist.legs.forEach((l, i) => l.position.y = .715 + Math.sin(t * 4 + i * 3.14) * .05);
  gulls.forEach((q, i) => { const a = t * (.16 + i * .013) + i * 1.3; q.position.set(-8 + Math.cos(a) * (15 + i * 3), 13 + i * 1.3 + Math.sin(a * 2), -26 + Math.sin(a) * 18); q.rotation.y = -a; const f = Math.sin(t * 6 + i) * .5; q.a.rotation.z = f; q.b.rotation.z = -f; q.visible = time < .85 && scan < .1 || time > 1.5; if (time > 1.5) q.position.z -= 52; });
  /* effects */
  rider.updateMatrixWorld(true); car.updateMatrixWorld(true); const eye = riderHead.getWorldPosition(V(0, 0, 0)), eye2 = driver.head.getWorldPosition(V(0, 0, 0)), n = beads.count, broken = clamp((p - 1.12) / .5);
  beads.visible = p > .6 && p < 1.75; if (beads.visible) for (let i = 0; i < n; i++) { const u = (i + .5) / n, pulse = Math.max(0, 1 - Math.abs(((t * .55) % 1.3) - u) * 7), s = (.026 + .034 * pulse) * clamp(sight * 1.6 - u * .5) + (broken > 0 ? .02 * (1 - broken) : 0); A.lerpVectors(eye, eye2, .06 + u * .88); A.y += Math.sin(u * Math.PI) * .5 - broken * broken * (1 + (i * 7 % 5) * .5); beads.setMatrixAt(i, M4.compose(A, Qi, B.setScalar(Math.max(s, 1e-4)))); } beads.instanceMatrix.needsUpdate = true;
  waiter.visible = scan > .02; rings.position.set(3.5, .07, rz); rings.material.uniforms.k.value = g("safe"); rings.visible = rings.material.uniforms.k.value > .01; paths.forEach((r, i) => { r.material.uniforms.k.value = clamp(g("paths") * 1.5 - i * .2); r.visible = r.material.uniforms.k.value > .01; }); goFirst.material.uniforms.k.value = sg; goFirst.visible = sg > .01;
  U.scan.value = scan; U.src.value.set(car.position.x - .43, 1.95, car.position.z); U.wave.value = still ? 200 : 4 + ((t * 26) % 105); if (scan > 0 && !still) U.wave.value = Math.max(U.wave.value, 0); const flick = .7 + .3 * Math.sign(Math.sin(t * 5));
  for (const [k, o, h] of [["you", rider, 1.05], ["person", walker, 1.05], ["bicycle", cyclist, 1.05], ["waiter", waiter, 1.05]]) { boxes[k].position.set(o.position.x, h + .05, o.position.z); boxes[k].rotation.y = o.rotation.y; boxes[k].material.opacity = scan * (k === "you" ? (still ? 1 : flick) : .9); boxes[k].visible = scan > .02; }
  /* camera: the subject sits beside the words on a wide screen and above them on a phone */
  vec("cam", p, camera.position); vec("aim", p, A); mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3); const far = camera.position.distanceTo(A);
  if (tall) { const i = Math.min(LAST - 1, Math.floor(p)), w = ease(clamp((p - i - .12) / .76)), side = mix(PHONE[i], PHONE[i + 1], w), hero = 1 - clamp(p * 1.4); A.x += side; A.y -= 7 * Math.max(hero, clamp(p - 7)); camera.position.sub(A).multiplyScalar(mix(1.42, 1, Math.max(hero, clamp((p - 7.2) * 1.4)))).add(A); camera.position.x += 2.4 * hero; } camera.position.x += (still ? 0 : Math.sin(t * .23) * .008 + mouse.sx * .055) * far; camera.position.y += (still ? 0 : Math.sin(t * .31) * .004 - mouse.sy * .03) * far; camera.position.y = Math.max(.6, camera.position.y);
  camera.fov = g("fov") * (tall ? 1.18 : 1); camera.lookAt(A); const sh = clamp(p * 1.5); camera.setViewOffset(W, H, tall ? 0 : -W * mix(.1, .17, sh), tall ? H * mix(.04, .17, sh) : 0, W, H); camera.updateMatrixWorld();
  sun.target.position.set(A.x * .6, 0, Math.min(A.z, rz)); sun.position.copy(sun.target.position).add(V(sunD.x, Math.max(sunD.y, .26), sunD.z).normalize().multiplyScalar(80)); sky.position.copy(camera.position); stars.position.copy(camera.position);
  const lab = clamp((p - 1.55) * 4); tag("you", A.set(rider.position.x, 2.55, rz), p < .5 ? 1 : 1 - (scan > .5 ? 1 : 0)); tag("car", A.set(car.position.x, 2.7, car.position.z), lab * (1 - clamp((p - 7.5) * 4)) * (scan > .5 ? 0 : 1)); tag("person", A.set(walker.position.x, 2.75, walker.position.z), scan > .6 ? 1 : 0); tag("person2", A.set(waiter.position.x, 2.75, waiter.position.z), scan > .6 ? 1 : 0); tag("bicycle", A.set(cyclist.position.x, 2.75, cyclist.position.z), scan > .6 ? 1 : 0); tag("what", A.set(rider.position.x, 3.15, rz), scan > .6 ? 1 : 0);
  tag("q", A.set(-1.2, 1.4, 3.2), clamp(g("paths") * 2 - 1)); if (speedo) speedo.textContent = Math.round(kmh);
  stage.style.setProperty("--dusk", (1 + clamp(time - 1) * .3 + scan * .35).toFixed(2)); renderer.render(scene, camera);
}
let prev = 0;
function loop(ms) {
  if (!seen) return; const dt = Math.min(.05, (ms - prev) / 1000 || .016); prev = ms; if (!still) now += dt; const goal = where(), old = p; p = still ? Math.round(goal) : p + (goal - p) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(goal - p) < .0005) p = goal; if (!still || old !== p || frames < 3) draw(dt);
  if (++frames === 2) stage.classList.add("on"); if (frames > 20 && frames < 200) { slow += dt > .03 ? 1 : 0; if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio * .7); slow = 0; size(); } }
  requestAnimationFrame(loop);
}
window.rideAt = (x, t = 3) => { window.rideInfo = renderer.info.render; seen = false; p = x; now = t; lastZ = null; kmh = 0; draw(.016); stage.classList.add("on"); }; // used for checking single frames
requestAnimationFrame(loop);
