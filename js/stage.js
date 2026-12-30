// The desk. One scene, one camera, driven by how far the page is scrolled.
// Every caption lives in index.html; this file only draws and decides which caption shows.
import * as T from "./lib/three.min.js";
import G from "./glyphs.js";

const root = document.documentElement;
const canvas = document.getElementById("stage");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const col = (h) => new T.Color(h);
const C = { mat: "#0d5f48", foam: "#ffb3c6", yellow: "#f5c53a", tape: "#2f6fd0", kraft: "#b98a5a", wood: "#e2bd86", ink: "#08281f", card: "#f3f1ea", night: "#052019" };

/* ---------- renderer, light, ground ---------- */
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene();
scene.background = col(C.mat);
scene.fog = new T.Fog(C.mat, 40, 130);
const FOV = 35, TAN = Math.tan((FOV / 2) * Math.PI / 180), D0 = 20, EYE = D0 * TAN;
const cam = new T.PerspectiveCamera(FOV, 1, 0.5, 400);
const hemi = new T.HemisphereLight("#ffffff", "#c9e2d6", 2.5);
const sun = new T.DirectionalLight("#fff4e2", 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 });
scene.add(hemi, sun, sun.target);

const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.92, ...o });
const mesh = (g, m, parent = scene, cast = true) => {
  const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
};
const box = (w, h, d, m, x = 0, y = 0, z = 0, p = scene) => { const o = mesh(new T.BoxGeometry(w, h, d), m, p); o.position.set(x, y, z); return o; };

const paint = (w, h, fn, repeat) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
const gridTile = (bg, line) => paint(1024, 1024, (g, w) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, w); g.strokeStyle = line;
  for (let i = 0; i <= 10; i++) {
    const p = i * w / 10; g.globalAlpha = i % 10 ? (i === 5 ? .34 : .17) : .62; g.lineWidth = i % 10 ? 2.5 : 7;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
  }
}, true);
const matTile = gridTile(C.mat, "#bfe6d2");
const plane = (w, h, tile, x, y, z, flat) => {
  const t = tile.clone(); t.repeat.set(w / 10, h / 10);
  const o = mesh(new T.PlaneGeometry(w, h), std("#ffffff", { map: t }), scene, false);
  if (flat) o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); return o;
};
plane(640, 300, matTile, 160, 0, 0, true);
plane(100, 60, matTile, 0, 30, -34);

/* ---------- letters that only line up from one spot ---------- */
const foamMat = std("#ffffff", { vertexColors: true });
const woodMat = std(C.wood), yellowMat = std(C.yellow, { roughness: .55 });
const stickGeo = new T.CylinderGeometry(.09, .09, 1, 8); stickGeo.translate(0, .5, 0);
const letterGeo = (ch, place, k, face, back) => {
  const g = G[ch], s = new T.Shape(g.outer.map(([x, y]) => new T.Vector2(x, y)));
  s.holes = g.holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x, y))));
  const geo = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  const p = geo.attributes.position, n = geo.attributes.normal, colors = [];
  const cf = col(face), cb = col(back), cs = col(face).multiplyScalar(.86);
  for (let i = 0; i < p.count; i++) {
    const kk = k + (1 - p.getZ(i)) * (1.15 / D0), [px, py] = place(p.getX(i), p.getY(i));
    const c = n.getZ(i) > .5 ? cf : n.getZ(i) < -.5 ? cb : cs;
    colors.push(c.r, c.g, c.b);
    p.setXYZ(i, px * kk, EYE + py * kk, D0 - D0 * kk);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
};
const cylBetween = (a, b, r, m, p, sides = 6) => {
  const v = b.clone().sub(a), o = mesh(new T.CylinderGeometry(r, r, v.length(), sides), m, p);
  o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return o;
};
const rulerTex = paint(1024, 160, (g, w, h) => {
  g.fillStyle = C.yellow; g.fillRect(0, 0, w, h); g.fillStyle = "#241a06"; g.font = "700 46px Familjen, sans-serif";
  for (let i = 0; i <= 50; i++) { const x = 12 + i * 20; g.fillRect(x, 0, 3, i % 5 ? 34 : 62); if (i % 10 === 0 && i < 50) g.fillText(i / 5, x + 10, 112); }
});

// Two pencils and a ruler standing in for one A.
function pencilA(place, k, cellW) {
  const g = new T.Group(), at = (x, y, dk = 0) => { const [px, py] = place(x, y), q = k + dk; return new T.Vector3(px * q, EYE + py * q, D0 - D0 * q); };
  const r = Math.min(.5, cellW * k * .115), side = r / (cellW * k);
  for (const s of [0, 1]) {
    const foot = at(s ? 1 - side : side, .02), top = at(s ? .5 - side * .1 : .5 + side * .1, 1, s ? .028 : 0);
    const dir = top.clone().sub(foot), L = dir.length(), u = dir.clone().normalize();
    const pt = (f) => foot.clone().addScaledVector(u, L * f);
    cylBetween(pt(.03), pt(.09), r * .96, std("#ff8fa9"), g, 16);
    cylBetween(pt(.09), pt(.125), r, std("#c9ced1", { metalness: .5, roughness: .4 }), g, 16);
    cylBetween(pt(.125), pt(.86), r, s ? std(C.tape, { roughness: .5 }) : yellowMat, g, 6);
    const cone = mesh(new T.ConeGeometry(r, L * .14, 6), woodMat, g); cone.position.copy(pt(.93)); cone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u);
    const lead = mesh(new T.ConeGeometry(r * .3, L * .043, 6), std("#20201f"), g); lead.position.copy(pt(.982)); lead.quaternion.copy(cone.quaternion);
  }
  const a = at(.05, .3, -.035), b = at(.95, .3, -.035), h = Math.abs(place(0, .11)[1] - place(0, 0)[1]) * k;
  const bar = mesh(new T.BoxGeometry(a.distanceTo(b), h, .12), std("#fff", { map: rulerTex, roughness: .5 }), g);
  bar.position.copy(a).add(b).multiplyScalar(.5);
  return g;
}

const posters = [];
function poster({ rows, x, face, back, bottom, depths, pencil }) {
  const group = new T.Group(); group.position.x = x; scene.add(group);
  const letters = [];
  const build = (aspect) => {
    for (const l of letters) l.g.traverse((o) => o.geometry && o.geometry !== stickGeo && o.geometry.dispose());
    group.clear(); letters.length = 0;
    const W = EYE * aspect, tall = aspect < 1, set = rows(tall), hpx = innerHeight;
    const top = 1 - 2 * (tall ? 62 : 58) / hpx, low = -1 + 2 * bottom(tall) / hpx, gapY = tall ? .02 : .035;
    const rh = (top - low - gapY * (set.length - 1)) / set.length;
    set.forEach((word, r) => {
      const mx = tall ? .04 : .016, gap = tall ? .022 : word.length > 5 ? .013 : .017, wide = [...word].map((c) => c === "W" ? 1.32 : c === "L" || c === "E" || c === "T" ? .9 : 1);
      const unit = (2 * (1 - mx) - gap * (word.length - 1)) / wide.reduce((a, b) => a + b);
      let cx = -1 + mx; const y0 = top - r * (rh + gapY) - rh;
      [...word].forEach((ch, i) => {
        const x0 = cx, w = unit * wide[i]; cx += w + gap;
        const place = (u, v) => [(x0 + u * w) * W, (y0 + v * rh) * EYE];
        const k = depths(r, i, set.length), g = new T.Group();
        const inner = pencil && r === 0 && pencil(tall) === i ? pencilA(place, k, w * W) : null;
        const [bx, by] = place(.5, 0), base = new T.Vector3(bx * k, EYE + by * k, D0 - D0 * (k + .03));
        if (inner) g.add(inner); else mesh(letterGeo(ch, place, k, face, back), foamMat, g);
        g.children[0].position.copy(base).negate(); g.position.copy(base);
        group.add(g);
        const sticks = (inner ? [] : [.24, .76]).map((u) => {
          const [sx] = place(u, 0), s = mesh(stickGeo, woodMat, group);
          s.position.set(sx * (k + .03), 0, base.z); s.scale.set(1, Math.max(.01, base.y + .5), 1); return s;
        });
        letters.push({ g, sticks, rx: 0, vx: 0, rz: 0, vz: 0 });
      });
    });
    for (const l of letters) l.g.traverse((o) => { o.userData.letter = l; });
  };
  const p = { build, letters, group, x }; posters.push(p); return p;
}
const zig = [.86, 1.5, 1.08, 1.32, .98, 1.55, 1.15], near = [.92, .66, 1.02, .74, .86];
const front = poster({
  x: 0, rows: (tall) => tall ? ["ATH", "ARVA", "GAWAS"] : ["ATHARVA", "GAWAS"], face: C.foam, back: C.kraft,
  bottom: () => 62, pencil: (tall) => tall ? 0 : 3,
  depths: (r, i, n) => r === n - 1 ? near[i] : n === 3 && r === 1 ? [1.2, .95, 1.34, 1.06][i] : zig[i],
});
const END = 390;
const back = poster({
  x: END, rows: () => ["SAY", "HELLO"], face: C.mat, back: C.kraft,
  bottom: (tall) => tall ? 258 : 172, depths: (r, i) => r ? near[4 - i] : [1.4, 1.02, 1.56][i],
});
const pinkTile = gridTile(C.foam, "#ffffff");
const pinkWall = plane(100, 60, pinkTile, END, 30, -34);
const pinkFloor = plane(100, 90, pinkTile, END, .02, 11, true);

/* ---------- the card behind the name ---------- */
const nameCard = new T.Mesh(new T.PlaneGeometry(9, 4.6), std("#ffffff"));
nameCard.receiveShadow = nameCard.castShadow = true; nameCard.position.set(0, 3.3, -.2); nameCard.rotation.set(0, Math.PI - .06, 0); nameCard.rotation.z = -.025;
const cardStand = new T.Group(); cardStand.position.z = -13.2; scene.add(cardStand); cardStand.add(nameCard);
box(9, 4.6, .2, std(C.kraft), 0, 3.3, -.05, cardStand).rotation.set(0, -.06, .025);
for (const s of [-1, 1]) box(.18, 4.6, .18, woodMat, s * 3.4, 2.2, .2, cardStand);
new FontFace("Kalam", "url(fonts/kalam-atharva.woff2)").load().then((f) => {
  document.fonts.add(f);
  nameCard.material.map = paint(1440, 736, (g, w, h) => {
    g.fillStyle = "#c79a68"; g.fillRect(0, 0, w, h);
    g.globalAlpha = .08; g.fillStyle = "#5b3a17"; for (let i = 0; i < w; i += 9) g.fillRect(i, 0, 3, h); g.globalAlpha = 1;
    g.fillStyle = C.ink; g.font = "700 400px Kalam"; g.textAlign = "center"; g.fillText("अथर्व", w / 2, h * .72);
    g.fillStyle = C.tape; for (const [x, y, r] of [[30, 30, -.7], [w - 30, 30, .7]]) { g.save(); g.translate(x, y); g.rotate(r); g.globalAlpha = .92; g.fillRect(-130, -34, 260, 68); g.restore(); }
  });
  nameCard.material.needsUpdate = true; wake();
}).catch(() => {});

/* ---------- pictures ---------- */
const loader = new T.TextureLoader(), waiting = [];
const picture = (src, at) => {
  const m = new T.MeshBasicMaterial({ color: "#d9ded8" });
  waiting.push({ at, go: () => loader.load(`assets/work/${src}.webp`, (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (m.userData.tex) m.userData.tex(t); m.map = t; m.color.set("#fff"); m.needsUpdate = true; wake(); }) });
  return m;
};
const face = (w, h, m, p, x, y, z, ry = 0) => { const o = mesh(new T.PlaneGeometry(w, h), m, p, false); o.position.set(x, y, z); o.rotation.y = ry; return o; };
const prop = (parent, x, z, h, lean = 1) => { for (const s of [-1, 1]) { const o = box(.22, h, .22, woodMat, x * s, h / 2 - .2, z * lean, parent); o.rotation.x = .3 * lean; } };
const tapeStrip = (p, x, y, z, r, ry = 0) => { const o = mesh(new T.PlaneGeometry(2, .55), std(C.tape), p, false); o.position.set(x, y, z); o.rotation.set(0, ry, r); return o; };

/* ---------- Livewires: a board with two sides ---------- */
const lw = new T.Group(); lw.position.x = 64; scene.add(lw);
box(16.6, 10.6, .5, std("#1b1b19"), 0, 6.5, 0, lw);
face(16, 10, picture("livewires-home", 2), lw, 0, 6.5, -.27, Math.PI);
face(16, 10, picture("livewires-dashboard", 3), lw, 0, 6.5, .27);
for (const s of [-1, 1]) { box(.5, 6, .5, yellowMat, s * 6, 1.6, 0, lw); box(.6, .5, 5, yellowMat, s * 6, .25, 0, lw); }
const phone = new T.Group(); phone.position.set(-10, 0, -5); phone.rotation.y = Math.PI - .35; lw.add(phone);
box(3.5, 7.4, .35, std("#141413"), 0, 3.9, 0, phone); face(3.2, 6.92, picture("livewires-mobile", 2), phone, 0, 3.9, .19);
// enquiry slips: they leave the website side and land on the admin side
const slipTex = paint(300, 180, (g, w, h) => { g.fillStyle = C.card; g.fillRect(0, 0, w, h); g.fillStyle = "#f7c600"; g.fillRect(0, 0, w, 34); g.fillStyle = "#1b1b19"; for (const [y, l] of [[62, 200], [92, 240], [122, 150]]) g.fillRect(24, y, l, 12); });
const slipMat = std("#fff", { map: slipTex, side: T.DoubleSide });
const slips = Array.from({ length: 7 }, (_, i) => { const o = mesh(new T.PlaneGeometry(2.4, 1.44), slipMat, lw); o.userData.i = i; return o; });
const moveSlips = (s) => slips.forEach((o) => {
  const i = o.userData.i, t = ease(2.95 + i * .07, 3.45 + i * .07, s), a = Math.sin(t * Math.PI), x = -5.4 + i * 1.8;
  o.position.set(x * mix(.8, 1.1, t), mix(3.2, .06 + i * .012, t) + a * (11 + (i % 3)), mix(-.5, 4.2 + (i % 3) * 1.1, t));
  o.rotation.set(mix(0, -Math.PI / 2, t) + a * 1.1, a * .5, a * (i % 2 ? .9 : -.7) + t * (i - 3) * .12); o.visible = t > .002;
});

/* ---------- Sheetal Empire: a model cinema ---------- */
const se = new T.Group(); se.position.x = 118; scene.add(se);
const SW = 19, SH = 10.7;
box(SW + 1, SH + 1, .5, std("#0b0b0b"), 0, 7.2, -5.3, se);
const filmMat = picture("sheetal-scroll", 4.4);
filmMat.userData.tex = (t) => { t.repeat.set(1, (SH / SW) / (3879 / 1000)); t.offset.y = 1 - t.repeat.y; };
face(SW, SH, filmMat, se, 0, 7.2, -5);
const curtain = std("#7d1f36", { side: T.DoubleSide });
for (const s of [-1, 1]) {
  const g = new T.PlaneGeometry(4.6, 14.4, 60, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6.2) * .35);
  g.computeVertexNormals(); const o = mesh(g, curtain, se); o.position.set(s * (SW / 2 + 1.9), 7.2, -4.5);
}
const seatMat = std(C.foam);
for (let r = 0; r < 3; r++) for (let i = -4; i <= 4; i++) {
  if (r === 1 && i === 2) continue; // someone always leaves a gap
  const x = i * 2.1 + (r % 2 ? 1 : 0), z = 5 + r * 2.8;
  box(1.6, 1.5, .4, seatMat, x, 1.25, z, se); box(1.6, .5, 1.2, seatMat, x, .6, z - .6, se);
}
const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: 0 } },
  vertexShader: "varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "varying float v;uniform float o;void main(){gl_FragColor=vec4(1.,.93,.8,1.)*o*(.03+.26*v*v);}" });
{ const g = new T.CylinderGeometry(.25, 7.4, 23, 4, 1, true); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); g.scale(1.15, .72, 1); const b = new T.Mesh(g, beamMat); b.position.set(0, 9.4, 6.6); b.rotation.x = -.19; se.add(b); }

/* ---------- GeoPilot: foam contours, scanned ---------- */
const geo = new T.Group(); geo.position.x = 172; scene.add(geo);
const N = 256, field = new Uint8Array(N * N * 4), rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(0, 1, x - i), v = ease(0, 1, y - j); return mix(mix(rnd(i, j), rnd(i + 1, j), u), mix(rnd(i, j + 1), rnd(i + 1, j + 1), u), v); };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const u = x / N * 3.6, v = y / N * 3.6; let h = noise(u + 3, v + 8) * .62 + noise(u * 2.1 + 9, v * 2.1) * .27 + noise(u * 4.4, v * 4.4 + 5) * .11;
  h = clamp((h - .24) * 1.75); const i = (y * N + x) * 4; field[i] = field[i + 1] = field[i + 2] = h * 255; field[i + 3] = 255;
}
const fieldTex = new T.DataTexture(field, N, N); fieldTex.minFilter = fieldTex.magFilter = T.LinearFilter; fieldTex.needsUpdate = true;
const GS = 17, LV = 9, SUB = 5, geoU = { f: { value: fieldTex }, scan: { value: 0 } };
const layerMat = (lv, edge) => new T.ShaderMaterial({ uniforms: { ...geoU, lv: { value: lv / LV }, edge: { value: edge }, stp: { value: 1 / LV } },
  vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `uniform sampler2D f;uniform float lv,edge,scan,stp;varying vec2 u;
  vec3 ramp(float t){vec3 a=vec3(.16,.40,.80),b=vec3(.18,.55,.38),c=vec3(.96,.77,.23),d=vec3(1.,.62,.70);return t<.2?a:t<.5?mix(b,c*.8+b*.2,(t-.2)/.3):t<.75?mix(c,d,(t-.5)/.25):mix(d,vec3(1.),(t-.75)/.3);}
  void main(){float h=texture2D(f,u).r;if(h<lv)discard;
  float sh=smoothstep(-.012,.02,texture2D(f,u+vec2(-.016,.014)).r-lv-stp);
  vec3 c=mix(vec3(.95,.945,.92),ramp(lv+stp*.5),smoothstep(-.004,.004,scan-u.x));
  c*=mix(1.,.74,sh*(1.-edge));c*=mix(1.,.8,edge);
  c=mix(c,vec3(1.),.9*(1.-smoothstep(0.,.006,abs(scan-u.x)))*stp*9.);
  gl_FragColor=vec4(c,1.);
  }` });
box(GS + 1.4, .8, GS + 1.4, std(C.kraft), 0, .4, 0, geo);
for (let l = 0; l < LV; l++) for (let s = 0; s < SUB; s++) {
  const o = new T.Mesh(new T.PlaneGeometry(GS, GS), layerMat(l, s < SUB - 1 ? 1 : 0)); o.rotation.x = -Math.PI / 2; o.position.y = .82 + (l + s / SUB) * .42; geo.add(o);
}
const sat = new T.Group(); geo.add(sat);
box(1.5, 1.5, 1.8, std(C.kraft), 0, 0, 0, sat);
const cell = std("#fff", { map: paint(256, 128, (g, w, h) => { g.fillStyle = "#17478f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a9c4ea"; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, 0, 64, 64); g.strokeRect(i * 64, 64, 64, 64); } }) });
for (const s of [-1, 1]) { box(.3, .14, .14, woodMat, 0, 0, s * 1.1, sat); box(1.3, .08, 3, cell, 0, 0, s * 2.7, sat); }
box(.02, 30, .02, std("#e9f3ee"), 0, 15.6, 0, sat);
const ray = new T.Mesh(new T.PlaneGeometry(GS, 7.4), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false })); ray.rotation.y = Math.PI / 2; ray.position.y = 4.5; geo.add(ray);

/* ---------- experiments ---------- */
// Unfold: the letter is three panels on two hinges
const uf = new T.Group(); uf.position.set(216, 0, 0); scene.add(uf);
const letterM = [0, 1, 2].map((i) => { const m = picture("unfold-simple", 7); m.userData.tex = null; return m; });
letterM.forEach((m, i) => { m.userData.tex = (t) => { t.repeat.set(1, 1 / 3); t.offset.y = (2 - i) / 3; }; });
const LW = 8.8, PH = 4, paper = std("#ffffff"), hinge = [];
for (let i = 0; i < 3; i++) {
  const h = new T.Group(); (i ? hinge[i - 1] : uf).add(h); hinge.push(h); h.position.y = i ? -PH : 12.9;
  box(LW, PH, .06, paper, 0, -PH / 2, 0, h); face(LW, PH, letterM[i], h, 0, -PH / 2, .035);
}
uf.rotation.x = 0; box(LW + 1.2, 13.4, .3, std(C.kraft), 0, 6.7, -.4, uf); prop(uf, 3, -2.4, 11, 1);
tapeStrip(uf, -LW / 2 + .3, 12.7, .12, .7); tapeStrip(uf, LW / 2 - .3, 12.7, .12, -.7);

// LogicLoop: a loop you can roll
const ll = new T.Group(); ll.position.set(245, 0, 0); scene.add(ll);
box(14.6, 9.4, .4, std("#0c0d12"), 0, 5.4, 0, ll); face(14, 8.75, picture("logicloop", 8), ll, 0, 5.4, .22); prop(ll, 5, -2, 8, 1);
const loop = new T.Group(); ll.add(loop);
{ const ring = (r0, r1, m) => { const s = new T.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const h = new T.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 48 }); mesh(g, m, loop); }; ring(1.9, 2.8, std("#8b7bff", { roughness: .5 })); ring(1.68, 1.9, std(C.kraft)); box(1.3, .5, 1.52, std("#b8adff"), 1.6, 2.32, .75, loop).rotation.z = -.62; }

// SatQuery: the same place on two dates
const sq = new T.Group(); sq.position.set(275, 0, 0); scene.add(sq);
box(14.6, 9.4, .4, std("#101312"), 0, 5.6, -2.4, sq); face(14, 8.75, picture("satquery", 9), sq, 0, 5.6, -2.18); prop(sq, 5, -4.4, 8, 1);
const tiles = ["flood-1", "flood-2"].map((n) => { const t = new T.Group(); box(4.4, 4.4, .25, std(C.card), 0, 0, 0, t); face(4, 4, picture(n, 9), t, 0, 0, .14); sq.add(t); return t; });

// The first website, taped to a card
const fs = new T.Group(); fs.position.set(307, 0, 0); scene.add(fs);
box(15.4, 8.7, .3, std(C.kraft), 0, 5.4, 0, fs); face(14, 7.13, picture("first-site", 10), fs, 0, 5.4, .2).rotation.z = .02; prop(fs, 5, -2, 8, 1);
tapeStrip(fs, -6.9, 8.8, .24, .72); tapeStrip(fs, 6.9, 9.1, .24, -.68); tapeStrip(fs, -6.9, 1.8, .24, -.7); tapeStrip(fs, 6.9, 2, .24, .72);
// loose things on the desk, so it feels used
[[34, 14, .5, C.yellow], [146, 13, .2, C.yellow], [193, 11, -.6, C.foam], [231, -9, .4, C.yellow], [291, -10, -.3, C.tape]].forEach(([x, z, r, c]) => {
  const g = new T.Group(), a = new T.Vector3(-5, .42, 0), b = new T.Vector3(4, .42, 0); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
  cylBetween(a, b, .42, std(c, { roughness: .5 }), g); const k = mesh(new T.ConeGeometry(.42, 1.3, 6), woodMat, g); k.position.set(4.65, .42, 0); k.rotation.z = -Math.PI / 2; const l = mesh(new T.ConeGeometry(.13, .4, 6), std("#222"), g); l.position.set(5.12, .42, 0); l.rotation.z = -Math.PI / 2;
});

/* ---------- the walk ---------- */
// s: stop, t: look at, az/el: direction the camera sits in, w/h: what must fit, side: leave room for a caption
const P = Math.PI, HERO = { t: [0, EYE, 0], az: 0, el: 0, hero: 1 };
const keys = [
  { s: 0, ...HERO }, { s: .06, ...HERO },
  { s: .62, t: [0, 5.5, -2], az: .82, el: .2, w: 24, wt: 17, h: 14, side: 1 }, { s: 1, t: [0, 5.5, -2], az: .98, el: .17, w: 24, wt: 17, h: 14, side: 1 },
  { s: 1.6, t: [0, 4.6, -12], az: 2.95, el: .05, w: 12, h: 9, side: 1 }, { s: 2, t: [1, 4.6, -12], az: 3.08, el: .06, w: 12, h: 9, side: 1 },
  { s: 2.55, t: [61.8, 6, 0], az: P + .12, el: .03, w: 23.5, h: 11.5, side: 1 }, { s: 2.95, t: [61.8, 6, 0], az: P - .1, el: .03, w: 23.5, h: 11.5, side: 1 },
  { s: 3.25, t: [64, 6.5, 0], az: P / 2, el: .22, w: 18, h: 13, side: .5 },
  { s: 3.6, t: [64, 5.6, 1], az: .16, el: .08, w: 17, h: 12, side: 1 }, { s: 4, t: [64, 5.6, 1], az: -.06, el: .06, w: 17, h: 12, side: 1 },
  { s: 4.5, t: [118, 6.2, -2], az: .12, el: .09, w: 25, h: 14, side: .8 }, { s: 5.3, t: [118, 6.6, -4], az: -.05, el: .04, w: 22, h: 13, side: .8 },
  { s: 5.75, t: [172, 2, 0], az: -.4, el: .42, w: 24, h: 17, side: 1 }, { s: 6.4, t: [172, 1.5, 0], az: .12, el: .86, w: 22, h: 19, side: 1 },
  { s: 6.8, t: [216, 6.6, 0], az: .3, el: .04, w: 12, h: 14.6, side: 1 }, { s: 7.3, t: [216, 6.6, 0], az: .05, el: .03, w: 12, h: 14.6, side: 1 },
  { s: 7.7, t: [244, 5.2, 0], az: -.32, el: .06, w: 18, h: 11, side: 1 }, { s: 8.15, t: [244, 5.2, 0], az: -.08, el: .05, w: 18, h: 11, side: 1 },
  { s: 8.55, t: [275, 5.2, 0], az: .3, el: .07, w: 16.5, h: 11, side: 1 }, { s: 9, t: [275, 5.2, 0], az: .06, el: .05, w: 16.5, h: 11, side: 1 },
  { s: 9.4, t: [307, 5.3, 0], az: -.24, el: .06, w: 16.5, h: 10.5, side: 1 }, { s: 9.85, t: [307, 5.3, 0], az: -.02, el: .05, w: 16.5, h: 10.5, side: 1 },
  { s: 10.35, t: [END, 5.5, -2], az: -.8, el: .16, w: 26, h: 15 },
  { s: 10.95, ...HERO, t: [END, EYE, 0] }, { s: 12, ...HERO, t: [END, EYE, 0] },
];
let W = 1, H = 1, aspect = 1;
const solve = (k) => {
  if (k.hero) return { ...k, d: D0, ox: 0, oy: 0 };
  const tall = aspect < .9, side = k.side || 0, fx = tall ? .94 : mix(.86, .58, side), fy = tall ? .52 : .74;
  return { ...k, d: Math.max((tall && k.wt || k.w) / (2 * TAN * aspect * fx), k.h / (2 * TAN * fy)), ox: tall ? 0 : .17 * side, oy: tall ? -.15 * Math.min(1, side * 2) : -.015 };
};
let path = [];
const view = { t: new T.Vector3() };
const at = (s) => {
  let i = 0; while (i < path.length - 2 && path[i + 1].s <= s) i++;
  const a = path[i], b = path[i + 1], t = ease(a.s, b.s, s), m = (k) => mix(a[k], b[k], t);
  const far = Math.abs(a.t[0] - b.t[0]) > 12 ? Math.sin(t * P) * 5 : 0; // step back while moving between stops
  view.t.set(mix(a.t[0], b.t[0], t), mix(a.t[1], b.t[1], t), mix(a.t[2], b.t[2], t));
  view.az = m("az"); view.el = m("el"); view.d = m("d") + far; view.ox = m("ox"); view.oy = m("oy"); return view;
};

/* ---------- scroll, captions, ruler ---------- */
const sections = [...document.querySelectorAll("main > section")].map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b }));
const caps = [...document.querySelectorAll(".say")].map((e) => { const [a, b] = e.dataset.in.split(" ").map(Number); return { e, a, b }; });
const links = [...document.querySelectorAll(".ruler a")].map((e) => ({ e, go: +e.dataset.go, from: +e.dataset.from }));
const marker = document.querySelector(".ruler i");
const measure = () => { for (const s of sections) { s.top = s.e.offsetTop; s.h = s.e.offsetHeight; } };
const stop = () => {
  const y = scrollY; let r = sections[0];
  for (const s of sections) if (y >= s.top) r = s;
  const last = r === sections.at(-1), h = last ? Math.max(1, r.h - innerHeight) : r.h;
  return mix(r.a, r.b, clamp((y - r.top) / h));
};
const goTo = (s, smooth = true) => {
  const r = sections.find((q) => s >= q.a && s <= q.b) || sections.at(-1), h = r === sections.at(-1) ? r.h - innerHeight : r.h;
  // long trips cut instead of racing through the whole desk
  const y = r.top + h * (s - r.a) / (r.b - r.a), long = Math.abs(y - scrollY) > innerHeight * 5;
  scrollTo({ top: y, behavior: smooth && !long ? "smooth" : "instant" }); if (long) S = stop();
};

let S = 0, want = 0, running = false, last = 0, px = 0, py = 0, tx = 0, ty = 0, dirty = 3, live = true;
const wake = () => { dirty = Math.max(dirty, 2); if (!running && live && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
const night = col(C.night), day = col(C.mat), pink = col(C.foam), sky = new T.Color();

function captions(s) {
  for (const c of caps) c.e.classList.toggle("on", s >= c.a && s <= c.b);
  let cur = links[0]; for (const l of links) if (s >= l.from) cur = l;
  for (const l of links) l === cur ? l.e.setAttribute("aria-current", "true") : l.e.removeAttribute("aria-current");
  marker.style.transform = `translateX(${clamp(s / 11) * 100}%)`;
  root.classList.toggle("poster", s < .1); root.classList.toggle("pink", s > 10.2); root.classList.toggle("night", s > 4.3 && s < 5.6);
}
function draw(s) {
  const v = at(s), calm = s < .06 || s > 10.95 ? .35 : 1;
  const az = v.az + px * .035 * calm, el = v.el - py * .02 * calm, d = v.d;
  cam.position.set(v.t.x + d * Math.sin(az) * Math.cos(el), Math.max(.8, v.t.y + d * Math.sin(el)), v.t.z + d * Math.cos(az) * Math.cos(el));
  cam.lookAt(v.t); cam.setViewOffset(W, H, -v.ox * W, -v.oy * H, W, H); cam.updateProjectionMatrix();
  const dark = ease(4.05, 4.5, s) * (1 - ease(5.3, 5.7, s)), rose = ease(9.95, 10.4, s);
  sky.copy(day).lerp(night, dark * .92).lerp(pink, rose); scene.background.copy(sky); scene.fog.color.copy(sky);
  scene.fog.near = d * 1.25 + 14; scene.fog.far = d * 1.25 + 95;
  hemi.intensity = mix(2.5, .3, dark); sun.intensity = mix(1.9, .12, dark); beamMat.uniforms.o.value = dark;
  sun.target.position.set(v.t.x, 0, 0); sun.position.set(v.t.x - 15, 30, 32);
  front.group.visible = s < 3.1; back.group.visible = s > 9.3; pinkFloor.visible = pinkWall.visible = s > 9.3;
  const grow = [ease(.02, .16, s), 1 - ease(10.86, 10.95, s)];
  [front, back].forEach((p, i) => p.letters.forEach((l) => l.sticks.forEach((k) => { k.scale.x = k.scale.z = Math.max(.001, grow[i]); k.visible = grow[i] > .01; })));
  const up = ease(.12, .6, s); cardStand.rotation.x = -(1 - up) * 1.5; cardStand.visible = up > .001 && s < 3.1;
  moveSlips(s);
  if (filmMat.map) filmMat.map.offset.y = mix(1 - filmMat.map.repeat.y, 0, ease(4.55, 5.5, s) * .92);
  const scan = ease(5.72, 6.42, s); geoU.scan.value = mix(-.01, 1.01, scan); ray.position.x = sat.position.x = (geoU.scan.value - .5) * GS; sat.position.y = 9; ray.visible = scan > 0 && scan < 1;
  const u = ease(6.55, 7.1, s); hinge[1].rotation.x = mix(-2.9, 0, u); hinge[2].rotation.x = mix(2.85, 0, ease(6.75, 7.2, s));
  const roll = ease(7.35, 8.15, s); loop.position.set(mix(10, -6.6, roll), 2.8, 3.2); loop.rotation.z = (10 - loop.position.x) / 2.8;
  const sp = ease(8.45, 8.95, s); tiles[0].position.set(mix(1, -4.6, sp), 2.35, 2.6); tiles[1].position.set(mix(1.4, 4.4, sp), 2.35, 2.2); tiles[0].rotation.set(-.12, .12 * sp, 0); tiles[1].rotation.set(-.12, -.12 * sp, 0);
  renderer.render(scene, cam);
}
const spring = (dt) => {
  let busy = false;
  for (const p of [front, back]) for (const l of p.letters) {
    if (Math.abs(l.rx) + Math.abs(l.vx) + Math.abs(l.rz) + Math.abs(l.vz) < .0008) { l.g.rotation.set(0, 0, 0); l.rx = l.vx = l.rz = l.vz = 0; continue; }
    l.vx += (-150 * l.rx - 7 * l.vx) * dt; l.vz += (-150 * l.rz - 7 * l.vz) * dt; l.rx += l.vx * dt; l.rz += l.vz * dt;
    l.g.rotation.set(l.rx, 0, l.rz); busy = true;
  }
  return busy;
};
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
  want = stop(); const f = 1 - Math.exp(-dt * 9);
  S = Math.abs(want - S) < .0004 ? want : mix(S, want, f);
  px = Math.abs(tx - px) < .002 ? tx : mix(px, tx, f * .6); py = Math.abs(ty - py) < .002 ? ty : mix(py, ty, f * .6);
  const busy = spring(dt);
  for (let i = waiting.length; i--;) if (S > waiting[i].at - 2.2) waiting.splice(i, 1)[0].go();
  captions(S); draw(S);
  if (dirty > 0) dirty--;
  if (live && !document.hidden && (S !== want || px !== tx || py !== ty || busy || dirty)) requestAnimationFrame(frame); else running = false;
}

/* ---------- size and input ---------- */
let sizeW = 0, sizeH = 0;
function resize() {
  const w = root.clientWidth, h = canvas.clientHeight || innerHeight; measure();
  if (w === sizeW && h === sizeH) return wake();
  sizeW = W = w; sizeH = H = h; aspect = w / h;
  renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 2 : 1.75)); renderer.setSize(w, h, false);
  cam.aspect = aspect; path = keys.map(solve); posters.forEach((p) => p.build(aspect)); wake();
}
const pick = new T.Raycaster(), pt = new T.Vector2(); let over = null;
const letterAt = (e) => {
  const p = S < 1 ? front : S > 10.4 ? back : null; if (!p) return null;
  pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); pick.setFromCamera(pt, cam);
  const hit = pick.intersectObjects(p.letters.map((l) => l.g), true)[0]; return hit ? hit.object.userData.letter : null;
};
const nudge = (l, power, dir) => { l.vx -= power; l.vz -= dir * power * .5; wake(); };
addEventListener("pointermove", (e) => {
  if (!live || e.pointerType === "touch") return;
  tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1;
  const l = letterAt(e); if (l && l !== over) nudge(l, .7, Math.sign(e.movementX || 1)); over = l; wake();
}, { passive: true });
addEventListener("click", (e) => { if (!live || e.target.closest("a,button")) return; const l = letterAt(e); if (l) nudge(l, 2.6, e.clientX / W > .5 ? 1 : -1); });
addEventListener("scroll", wake, { passive: true });
addEventListener("resize", () => live && resize());
document.addEventListener("visibilitychange", wake);
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-go]"); if (!a || !live) return;
  e.preventDefault(); goTo(+a.dataset.go); history.replaceState(null, "", a.getAttribute("href"));
});
// tabbing to a link in a caption walks the camera there
document.addEventListener("focusin", (e) => {
  const c = live && caps.find((q) => q.e.contains(e.target)); if (c && !c.e.classList.contains("on")) { goTo(clamp((c.a + c.b) / 2, 0, 12), false); S = want = stop(); captions(S); wake(); }
});
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.readFlat(); });

export function setLive(on) { live = on; if (on) { sizeW = 0; resize(); } }
export const debug = { goTo, stop, jump(s) { goTo(s, false); S = want = stop(); captions(S); draw(S); return S; }, info: renderer.info };

measure(); resize(); S = stop(); captions(S); draw(S);
root.classList.add("ready");
const id = location.hash && document.querySelector(`.ruler a[href="${CSS.escape(location.hash).replace("\\#", "#")}"]`);
if (id) { goTo(+id.dataset.go, false); S = stop(); }
wake();
