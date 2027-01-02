// The set. One scene, one camera, driven by how far the page is scrolled.
// Every caption lives in index.html; this file only draws and decides which caption shows.
import * as T from "./lib/three.min.js";
import G from "./glyphs.js";

const root = document.documentElement;
const canvas = document.getElementById("stage");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const col = (h) => new T.Color(h);
const C = { sky: "#9dbcc3", red: "#cc1f0b", yellow: "#d8ae2c", ply: "#d3a872", wood: "#d9b27a", ink: "#1a140c", card: "#f4ead6", dark: "#0e0f0f", teal: "#2f6170" };

/* ---------- renderer, light, ground ---------- */
// phones and tablets get a lighter version: cheaper light, fewer pixels, shadows redrawn only at a few points
const lite = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 700;
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = !lite;
const scene = new T.Scene();
scene.background = col(C.sky);
scene.fog = new T.Fog(C.sky, 40, 130);
const FOV = 35, TAN = Math.tan((FOV / 2) * Math.PI / 180), D0 = 20, EYE = D0 * TAN;
const cam = new T.PerspectiveCamera(FOV, 1, 0.5, 400);
const hemi = new T.HemisphereLight("#ffffff", "#dfe6e6", 2.5);
const sun = new T.DirectionalLight("#fff1dc", 1.9);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 });
scene.add(hemi, sun, sun.target);

const std = (color, { roughness = .92, ...o } = {}) => lite ? new T.MeshLambertMaterial({ color, ...o }) : new T.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g, m, parent = scene, cast = true) => {
  const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
};
const box = (w, h, d, m, x = 0, y = 0, z = 0, p = scene) => { const o = mesh(new T.BoxGeometry(w, h, d), m, p); o.position.set(x, y, z); return o; };
const paint = (w, h, fn, repeat) => {
  const c = document.createElement("canvas"), q = lite && w > 1000 ? .55 : 1, g = c.getContext("2d"); c.width = w * q; c.height = h * q; g.scale(q, q); fn(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = lite ? 2 : 8;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};
const blank = paint(2, 2, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 2, 2); });
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// painted studio floorboards, seen end on
const boards = paint(1024, 1024, (g, w) => {
  for (let r = 0; r < 12; r++) for (let i = 0, x = -rand() * 400; x < w; i++) {
    const l = 300 + rand() * 260, v = 62 + rand() * 20; g.fillStyle = `rgb(${v},${v + 3},${v + 5})`; g.fillRect(x, r * w / 12, l, w / 12);
    g.fillStyle = "#15171899"; g.fillRect(x, r * w / 12, 3, w / 12); x += l;
  }
  g.fillStyle = "#121415"; for (let r = 0; r < 12; r++) g.fillRect(0, r * w / 12, w, 4);
}, true);
boards.repeat.set(640 / 14, 300 / 14);
{ const f = mesh(new T.PlaneGeometry(640, 300), std("#fff", { map: boards, roughness: .62 }), scene, false); f.rotation.x = -Math.PI / 2; f.position.x = 160; }
const skyMat = std(C.sky);
// a paper backdrop: wall, curve and floor in one sweep. From behind it isn't there.
const backdrop = (x) => {
  const prof = [[60, -34], [6, -34]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; prof.push([6 - 5.97 * Math.sin(a), -34 + 6 * (1 - Math.cos(a))]); } prof.push([.03, 15]);
  const v = [], n = []; for (let i = 0; i < prof.length - 1; i++) { const [y0, z0] = prof[i], [y1, z1] = prof[i + 1], q = [[-52, y0, z0], [-52, y1, z1], [52, y0, z0], [52, y0, z0], [-52, y1, z1], [52, y1, z1]]; q.forEach((c) => v.push(...c)); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  const o = mesh(g, skyMat, scene, false); o.position.x = x; return o;
};
const setFront = backdrop(0);

/* ---------- letters that only line up from one spot ---------- */
const foamMat = std("#ffffff", { vertexColors: true }), woodMat = std(C.wood), yellowMat = std(C.yellow, { roughness: .55 }), wire = std("#5d6466");
const stickGeo = new T.BoxGeometry(.24, 1, .24); stickGeo.translate(0, .5, 0);
const wireGeo = new T.CylinderGeometry(.025, .025, 1, 5); wireGeo.translate(0, .5, 0);
const letterGeo = (ch, place, k, thick = 1.15) => {
  const g = G[ch], s = new T.Shape(g.outer.map(([x, y]) => new T.Vector2(x, y)));
  s.holes = g.holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x, y))));
  const geo = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  const p = geo.attributes.position, n = geo.attributes.normal, colors = [];
  const cf = col(C.red), cb = col(C.ply), cs = col(C.red).multiplyScalar(.7);
  for (let i = 0; i < p.count; i++) {
    const kk = k + (1 - p.getZ(i)) * (thick / D0), [px, py] = place(p.getX(i), p.getY(i));
    const c = n.getZ(i) > .5 ? cf : n.getZ(i) < -.5 ? cb : cs;
    colors.push(c.r, c.g, c.b);
    p.setXYZ(i, px * kk, EYE + py * kk, D0 - D0 * kk);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
};

// phones: unpack pictures off the main thread, so a picture arriving never stops the scroll.
// A few browsers ignore the flip, so try it on two pixels first and use the ordinary loader there.
const offThread = lite && self.createImageBitmap ? (async () => {
  const c = document.createElement("canvas"); c.width = 1; c.height = 2; const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1);
  const b = await createImageBitmap(c, { imageOrientation: "flipY" }); g.clearRect(0, 0, 1, 2); g.drawImage(b, 0, 0); return g.getImageData(0, 1, 1, 1).data[3] > 200;
})().catch(() => false) : Promise.resolve(false);
const plain = new T.TextureLoader();
const loadTex = async (url) => {
  let t;
  if (await offThread) try {
    const q = await fetch(url); if (!q.ok) throw 0;
    t = new T.CanvasTexture(await createImageBitmap(await q.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none" })); t.flipY = false;
  } catch { t = null; }
  t ||= await plain.loadAsync(url);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = lite ? 2 : 8; return t;
};

/* the portrait, printed on card: one picture in front, thin plywood silhouettes behind it */
const manTex = await loadTex("assets/me.webp");
const manMat = new T.MeshBasicMaterial({ map: manTex, alphaTest: .5, side: T.FrontSide, color: "#fff" });
const manBack = std(C.ply, { side: T.DoubleSide, roughness: .9 });
manBack.onBeforeCompile = (sh) => { sh.uniforms.cut = { value: manTex }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCut=uv;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D cut;varying vec2 vCut;").replace("#include <clipping_planes_fragment>", "if(texture2D(cut,vCut).a<.5)discard;"); };
const manShadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: manTex, alphaTest: .5 });
const MAN = { w: 1106, h: 1032, x: 640 }; // x: the middle of the face, in pixels

const posters = [];
function poster({ x, layout, depth }) {
  const group = new T.Group(); group.position.x = x; scene.add(group);
  const letters = [], p = { letters, group, x, man: null };
  p.build = (aspect) => {
    group.traverse((o) => { if (o.geometry && o.geometry !== stickGeo && o.geometry !== wireGeo) o.geometry.dispose(); });
    group.clear(); letters.length = 0;
    const W = EYE * aspect, L = layout(aspect), gap = aspect < 1 ? .018 : .01; let n = 0;
    for (const part of L.words) {
      const wide = [...part.w].map((c) => c === "W" ? 1.3 : c === "I" ? .42 : 1), unit = (part.x1 - part.x0 - gap * (part.w.length - 1)) / wide.reduce((a, b) => a + b);
      let cx = part.x0;
      [...part.w].forEach((ch, i) => {
        const x0 = cx, w = unit * wide[i]; cx += w + gap;
        const place = (u, v) => [(x0 + u * w) * W, (mix(part.y0, part.y1, v)) * EYE];
        const k = depth(part.top, n++), g = new T.Group(), [bx, by] = place(.5, part.top ? 1 : 0), base = new T.Vector3(bx * k, EYE + by * k, D0 - D0 * (k + .03));
        const m = mesh(letterGeo(ch, place, k), foamMat, g); m.position.copy(base).negate(); g.position.copy(base); group.add(g);
        const sticks = [.24, .76].map((u) => {
          const s = mesh(part.top ? wireGeo : stickGeo, part.top ? wire : woodMat, group), sx = place(u, 0)[0] * (k + .03);
          if (part.top) { s.position.set(sx, base.y - .4, base.z); s.scale.y = 50; } else { s.position.set(sx, 0, base.z - .35); s.scale.y = Math.max(.3, base.y + 2.4); }
          return s;
        });
        letters.push({ g, sticks, y: base.y, hang: part.top, rx: 0, vx: 0, rz: 0, vz: 0 });
      });
    }
    // the portrait stands between the two rows
    const u = L.man.size / 1032 * EYE, man = new T.Group(), geo = new T.PlaneGeometry(MAN.w * u, MAN.h * u);
    const f = new T.Mesh(geo, manMat); f.castShadow = true; f.customDepthMaterial = manShadow; f.renderOrder = 1; man.add(f);
    for (let i = 1, n = lite ? 3 : 6; i <= n; i++) { const b = new T.Mesh(geo, manBack); b.position.z = -i * .3 / n; man.add(b); }
    for (const s of [-1, 1]) box(.3, MAN.h * u * .26, .3, woodMat, s * MAN.w * u * .12, -MAN.h * u * .37, -.5, man);
    man.position.set((MAN.w / 2 - MAN.x) * u + L.man.x * W, EYE + (L.man.y0 + L.man.size / 2) * EYE, 0); group.add(man); p.man = man;
    for (const l of letters) l.g.traverse((o) => { o.userData.letter = l; });
  };
  posters.push(p); return p;
}
const far = [1.22, 1.62, 1.36, 1.5, 1.28, 1.7, 1.4], near = [.9, .68, .82, .74, .92];
const px2 = (n) => 2 * n / H;
// the canvas is taller than what a phone shows while its address bar is open, so letters stand clear of that and the chapter links
const foot = () => -1 + px2(H - Math.min(H, innerHeight) + document.querySelector(".chap").offsetHeight + 7);
// on phones each name takes one row across the full width, with the portrait between them
const tallRows = (rows, from, to, gap = .022) => { const h = (to - from + gap) / rows.length; return rows.map((w, i) => ({ w, top: 1, x0: -.955, x1: .955, y1: to - i * h, y0: to - (i + 1) * h + gap })); };
const front = poster({
  x: 0, depth: (top, i) => top ? far[i % 7] : near[i % 5],
  layout: (a) => a < 1.05
    ? { words: [...tallRows(["ATHARVA"], .36, 1 - px2(58)), { w: "GAWAS", x0: -.955, x1: .955, y0: foot(), y1: foot() + .44 }], man: { size: 1.42, y0: foot() - .22, x: 0 } }
    : { words: [{ w: "ATH", top: 1, x0: -.98, x1: -.44 / a, y0: .03, y1: 1 - px2(58) }, { w: "ARVA", top: 1, x0: .42 / a, x1: .98, y0: .03, y1: 1 - px2(58) }, { w: "GAW", x0: -.98, x1: -.5 / a, y0: foot(), y1: -.02 }, { w: "AS", x0: .58 / a, x1: .98, y0: foot(), y1: -.02 }], man: { size: 1.62, y0: -1.02, x: 0 } },
});
const END = 430;
const back = poster({
  x: END, depth: (top, i) => top ? far[i % 7] : near[(i + 1) % 5],
  layout: (a) => a < 1.05
    ? { words: [...tallRows(["WRITE"], .44, 1 - px2(58)), { w: "TO", top: 1, x0: -.955, x1: -.08, y0: foot() * .75 + .67, y1: .42 }, { w: "ME", top: 1, x0: .08, x1: .955, y0: foot() * .75 + .67, y1: .42 }], man: { size: 1.3, y0: foot() - .22, x: 0 } }
    : { words: [{ w: "WRITE", top: 1, x0: -.98, x1: .98, y0: .03, y1: 1 - px2(58) }, { w: "TO", x0: -.98, x1: -.5 / a, y0: foot(), y1: -.02 }, { w: "ME", x0: .58 / a, x1: .98, y0: foot(), y1: -.02 }], man: { size: 1.62, y0: -1.02, x: 0 } },
});
const setBack = backdrop(END);

/* ---------- the plywood wall behind the name. It lifts. ---------- */
const wall = new T.Group(); wall.position.set(0, 0, -13); scene.add(wall);
const WW = 17, WH = 14;
const wallFace = mesh(new T.PlaneGeometry(WW, WH), std(C.ply, { map: blank }), wall); wallFace.position.set(0, WH / 2, -.16); wallFace.rotation.y = Math.PI;
box(WW, WH, .3, std(C.ply), 0, WH / 2, 0, wall);
for (let i = -2; i <= 2; i++) box(.3, WH, .5, woodMat, i * 4, WH / 2, .4, wall);
for (const s of [-1, 1]) box(.06, 40, .06, wire, s * 6, WH + 20, 0, wall);
const hand = (src, name) => new FontFace(name, `url(fonts/${src}.woff2)`).load().then((f) => document.fonts.add(f));
Promise.all([hand("kalam-atharva", "Kalam Deva"), hand("kalam-latin", "Kalam"), document.fonts.load('900 40px "Big Shoulders"')]).then(() => {
  wallFace.material.map = paint(1700, 1400, (g, w, h) => {
    g.fillStyle = "#d3a872"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.globalAlpha = .04 + rand() * .06; g.fillStyle = rand() > .5 ? "#7a4d1e" : "#fff0d0"; g.fillRect(0, rand() * h, w, 1 + rand() * 5); }
    g.globalAlpha = .5; g.fillStyle = "#6d451c"; for (const x of [0, 425, 850, 1275]) g.fillRect(x, 0, 4, h); g.fillRect(0, h / 2, w, 4); g.globalAlpha = 1;
    g.fillStyle = C.ink; g.textBaseline = "alphabetic";
    const t = (s, f, x, y, r = 0, c = C.ink) => { g.save(); g.translate(x, y); g.rotate(r); g.font = f; g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
    t("WHAT I BUILD WITH", '900 130px "Big Shoulders"', 120, 250); t("HTML CSS", '900 360px "Big Shoulders"', 112, 590); t("JS  NODE", '900 360px "Big Shoulders"', 112, 930);
    t("अथर्व", '700 170px "Kalam Deva"', 1250, 250, -.03, "#a01a0a");
    t("Express: still learning it", "700 88px Kalam", 130, 1110, -.015, "#a01a0a"); t("Python, a bit", "700 88px Kalam", 160, 1250, .01, "#a01a0a");
  });
  wallFace.material.color.set("#fff"); renderer.initTexture(wallFace.material.map); wake();
}).catch(() => {});

/* ---------- pictures ---------- */
const waiting = [];
const picture = (src, at) => {
  const m = new T.MeshBasicMaterial({ color: "#d9ded8", map: blank });
  waiting.push({ at, go: () => loadTex(`assets/work/${lite ? "phone/" : ""}${src}.webp`).then((t) => { if (m.userData.tex) m.userData.tex(t); m.map = t; m.color.set("#fff"); renderer.initTexture(t); wake(); }, () => {}) });
  return m;
};
const face = (w, h, m, p, x, y, z, ry = 0) => { const o = mesh(new T.PlaneGeometry(w, h), m, p, false); o.position.set(x, y, z); o.rotation.y = ry; return o; };
const prop = (parent, x, z, h, lean = 1) => { for (const s of [-1, 1]) { const o = box(.22, h, .22, woodMat, x * s, h / 2 - .2, z * lean, parent); o.rotation.x = .3 * lean; } };
const tapeStrip = (p, x, y, z, r, ry = 0) => { const o = mesh(new T.PlaneGeometry(2, .55), std(C.yellow), p, false); o.position.set(x, y, z); o.rotation.set(0, ry, r); return o; };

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
  const i = o.userData.i, t = ease(3.2 + i * .05, 3.55 + i * .05, s), a = Math.sin(t * Math.PI), x = -5.4 + i * 1.8;
  o.position.set(x * mix(.8, 1.1, t), mix(3.2, .06 + i * .012, t) + a * (11 + (i % 3)), mix(-.5, 4.2 + (i % 3) * 1.1, t));
  o.rotation.set(mix(0, -Math.PI / 2, t) + a * 1.1, a * .5, a * (i % 2 ? .9 : -.7) + t * (i - 3) * .12); o.visible = t > .002;
});

/* ---------- Sheetal Empire: a model cinema ---------- */
const se = new T.Group(); se.position.x = 108; scene.add(se);
const SW = 19, SH = 10.7;
box(SW + 1, SH + 1, .5, std("#0b0b0b"), 0, 7.2, -5.3, se);
const filmMat = picture("sheetal-scroll", 4.4);
filmMat.userData.tex = (t) => { t.repeat.set(1, (SH / SW) / (3879 / 1000)); t.offset.y = 1 - t.repeat.y; };
face(SW, SH, filmMat, se, 0, 7.2, -5);
const curtain = std("#a81f17", { side: T.DoubleSide });
for (const s of [-1, 1]) {
  const g = new T.PlaneGeometry(4.6, 14.4, 60, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 6.2) * .35);
  g.computeVertexNormals(); const o = mesh(g, curtain, se); o.position.set(s * (SW / 2 + 1.9), 7.2, -4.5);
}
const seatMat = std("#8d2436");
for (let r = 0; r < 3; r++) for (let i = -4; i <= 4; i++) {
  if (r === 1 && i === 2) continue; // someone always leaves a gap
  const x = i * 2.1 + (r % 2 ? 1 : 0), z = 5 + r * 2.8;
  box(1.6, 1.5, .4, seatMat, x, 1.25, z, se); box(1.6, .5, 1.2, seatMat, x, .6, z - .6, se);
}
const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: 0 } },
  vertexShader: "varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "varying float v;uniform float o;void main(){gl_FragColor=vec4(1.,.93,.8,1.)*o*(.03+.26*v*v);}" });
{ const g = new T.CylinderGeometry(.25, 7.4, 23, 4, 1, true); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); g.scale(1.15, .72, 1); const b = new T.Mesh(g, beamMat); b.position.set(0, 9.4, 6.6); b.rotation.x = -.19; se.add(b); }

/* ---------- Delulu: passages leave the document and land under the answer ---------- */
const dl = new T.Group(); dl.position.x = 138; scene.add(dl);
box(14.6, 10.3, .4, std("#111111"), 3, 5.9, -1.4, dl); face(14, 9.72, picture("delulu-chat", 5.8), dl, 3, 5.9, -1.18);
for (const s of [-1, 1]) { const o = box(.22, 9, .22, woodMat, 3 + s * 5, 4.3, -3.2, dl); o.rotation.x = .3; }
const doc = new T.Group(); doc.position.set(-7.6, 0, 1.6); doc.rotation.y = .3; dl.add(doc);
const pageMat = picture("delulu-page", 5.8); pageMat.userData.tex = (t) => { t.repeat.set(1, .56); t.offset.y = .44; };
box(6.6, 4.9, .16, std("#fff"), 0, 5.4, 0, doc); face(6.4, 4.64, pageMat, doc, 0, 5.4, .1); box(.5, 3.4, .5, woodMat, 0, 1.6, -.2, doc); box(3, .3, 2, woodMat, 0, .15, -.2, doc);
const passage = paint(420, 120, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; g.fillRect(0, 0, 12, h); for (const [y, l] of [[26, 350], [54, 372], [82, 230]]) g.fillRect(34, y, l, 11); });
const passages = [0, 1, 2].map(() => mesh(new T.BoxGeometry(4.2, 1.2, .08), std("#fff", { map: passage }), dl));
const movePassages = (s) => passages.forEach((o, i) => {
  const t = ease(5.8 + i * .1, 6.2 + i * .1, s), a = Math.sin(t * Math.PI);
  o.position.set(mix(-7.5, -1.6 + i * 4.6, t), mix(6.3 - i * 1.1, .66, t) + a * 1.6, mix(1.9, 2.4, t) + a * 1.6);
  o.rotation.set(-.2 * t, mix(.3, 0, t) + a * .4, a * (i % 2 ? .25 : -.2)); o.visible = t > .002;
});

/* ---------- GeoPilot: its real Bandra map on a table, with a pin on every place it ranked ---------- */
const geo = new T.Group(); geo.position.x = 172; scene.add(geo);
const MW = 18, MH = 11.68;
box(MW + 1, .6, MH + 1, std(C.ply), 0, .5, 0, geo);
{ const m = face(MW, MH, picture("geopilot-map", 6.8), geo, 0, .82, 0); m.rotation.x = -Math.PI / 2; }
// positions are read off the screenshot, in its pixels; the first is the starting point
const spot = (x, y) => [(x / 1611 - .5) * MW, ((y - 607) / 1045 - .5) * MH];
const START = [878, 1125], PLACES = [[797, 977], [745, 910], [1019, 984], [1047, 1175], [1007, 915], [1133, 962], [708, 850], [618, 952], [616, 1189], [583, 1300], [842, 1389], [1182, 883], [484, 868], [476, 1042], [434, 1214], [558, 1387], [399, 952], [389, 1277], [751, 639], [982, 1572]];
const pinGeo = new T.CylinderGeometry(.07, .03, 1.5, 8), headGeo = new T.SphereGeometry(.34, 20, 14);
const pin = ([x, y], m, k) => { const g = new T.Group(), [a, b] = spot(x, y); mesh(pinGeo, wire, g).position.y = .75; mesh(headGeo, m, g).position.y = 1.7; g.position.set(a, .82, b); g.scale.setScalar(k); geo.add(g); return g; };
const startPin = pin(START, std("#d9381e", { roughness: .4 }), 1.5), pinMat = std("#165c40", { roughness: .4 }), pins = PLACES.map((q) => pin(q, pinMat, 1));
const walkWay = [START, [797, 977], [757, 918], [745, 910]].map(([x, y]) => spot(x, y)), ways = walkWay.slice(1).map(([x, z], i) => {
  const [a, b] = walkWay[i], g = new T.BoxGeometry(.16, .08, 1); g.translate(0, 0, .5);
  const o = mesh(g, std("#11201a"), geo, false); o.position.set(a, .9, b); o.rotation.y = Math.atan2(x - a, z - b); o.userData.l = Math.hypot(x - a, z - b); return o;
});
const movePins = (s) => {
  const drop = (t) => .82 + (1 - t) * (1 - t) * 16;
  const d = ease(6.62, 6.82, s); startPin.position.y = drop(d); startPin.visible = d > 0;
  pins.forEach((g, i) => { const t = ease(6.8 + i * .013, 6.96 + i * .013, s); g.position.y = drop(t); g.visible = t > 0; });
  ways.forEach((o, i) => { const t = clamp((s - 7.2 - i * .07) / .07); o.scale.z = Math.max(.001, t * o.userData.l); o.visible = t > 0; });
};

/* ---------- experiments ---------- */
// Unfold: the letter is three panels on two hinges
const uf = new T.Group(); uf.position.set(216, 0, 0); scene.add(uf);
const letterM = picture("unfold-simple", 8);
const LW = 8.8, PH = 4, paper = std("#ffffff"), hinge = [];
for (let i = 0; i < 3; i++) {
  const h = new T.Group(); (i ? hinge[i - 1] : uf).add(h); hinge.push(h); h.position.y = i ? -PH : 12.9;
  box(LW, PH, .06, paper, 0, -PH / 2, 0, h); const uv = face(LW, PH, letterM, h, 0, -PH / 2, .035).geometry.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, (2 - i + uv.getY(j)) / 3);
}
uf.rotation.x = 0; box(LW + 1.2, 13.4, .3, std(C.ply), 0, 6.7, -.4, uf); prop(uf, 3, -2.4, 11, 1);
tapeStrip(uf, -LW / 2 + .3, 12.7, .12, .7); tapeStrip(uf, LW / 2 - .3, 12.7, .12, -.7);

// LogicLoop: a loop you can roll
const ll = new T.Group(); ll.position.set(245, 0, 0); scene.add(ll);
box(14.6, 9.4, .4, std("#0c0d12"), 0, 5.4, 0, ll); face(14, 8.75, picture("logicloop", 9), ll, 0, 5.4, .22); prop(ll, 5, -2, 8, 1);
const loop = new T.Group(); ll.add(loop);
{ const ring = (r0, r1, m) => { const s = new T.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2); const h = new T.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(h); const g = new T.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false, curveSegments: 48 }); mesh(g, m, loop); }; ring(1.9, 2.8, std("#cc1f0b", { roughness: .5 })); ring(1.68, 1.9, std(C.ply)); box(1.3, .5, 1.52, std("#e6604e"), 1.6, 2.32, .75, loop).rotation.z = -.62; }

// SatQuery: the same place on two dates
const sq = new T.Group(); sq.position.set(275, 0, 0); scene.add(sq);
box(14.6, 9.4, .4, std("#101312"), 0, 5.6, -2.4, sq); face(14, 8.75, picture("satquery", 10), sq, 0, 5.6, -2.18); prop(sq, 5, -4.4, 8, 1);
const tiles = ["flood-1", "flood-2"].map((n) => { const t = new T.Group(); box(4.4, 4.4, .25, std(C.card), 0, 0, 0, t); face(4, 4, picture(n, 10), t, 0, 0, .14); sq.add(t); return t; });

// early projects, oldest first
const early = new T.Group(); early.position.set(307, 0, 0); scene.add(early);
const hung = [["first", "MY FIRST WEBSITE"], ["calc", "CALCULATOR"], ["simon", "SIMON GAME"], ["weather", "WEATHER APP"], ["ngo", "NGO WEBSITE"]].map(([src, name], i) => {
  const g = new T.Group(); early.add(g); box(6.7, 4.5, .25, std("#141413"), 0, 0, 0, g); face(6.4, 4, picture("early-" + src, 11), g, 0, .1, .14);
  const tag = mesh(new T.PlaneGeometry(4.6, 1), std("#fff", { map: blank }), g); tag.position.set(-1, -2.9, .16);
  document.fonts.load('900 40px "Big Shoulders"').then(() => { tag.material.map = paint(460, 100, (c, w, h) => { c.fillStyle = C.card; c.fillRect(0, 0, w, h); c.fillStyle = "#c9200c"; c.font = '900 58px "Big Shoulders"'; c.fillText(name, 20, 71); }); wake(); });
  for (const q of [-1, 1]) box(.04, 40, .04, wire, q * 2.8, 22.2, 0, g);
  return g;
});
const hang = (tall) => hung.forEach((g, i) => tall ? g.position.set(i === 4 ? 0 : (i % 2 ? 3.6 : -3.6), 4 + Math.floor(i / 2) * 6.2, i * .3) : g.position.set((i - 2) * 7.4, i % 2 ? 9.4 : 7.2, Math.abs(i - 2) * .9));

/* ---------- the walk ---------- */
// s: stop, t: look at, az/el: direction the camera sits in, w/h: what must fit, side: leave room for a caption
const P = Math.PI, HERO = { t: [0, EYE, 0], az: 0, el: 0, hero: 1 };
const keys = [
  { s: 0, ...HERO }, { s: .06, ...HERO },
  { s: .62, t: [0, 6, -2], az: .8, el: .14, w: 26, wt: 12.5, h: 13.5, free: 1 }, { s: 1, t: [0, 6, -3], az: 1, el: .12, w: 27, wt: 13, h: 14, free: 1 },
  { s: 1.55, t: [0, 7, -13], az: 2.9, el: .03, w: 18, wt: 15, h: 14.6 }, { s: 1.95, t: [0, 7, -13], az: 3.1, el: .02, w: 18, wt: 15, h: 14.6 },
  { s: 2.3, t: [0, 6.5, -4], az: 3.2, el: .04, w: 21, wt: 14, h: 14 }, { s: 2.6, t: [0, 6.5, -3], az: 3.28, el: .05, w: 21, wt: 14, h: 14 },
  { s: 3, t: [61.8, 6, 0], tt: [63.6, 6, 0], az: P + .12, el: .03, w: 23.5, wt: 14.6, h: 11.5 }, { s: 3.2, t: [61.8, 6, 0], tt: [63.6, 6, 0], az: P - .1, el: .03, w: 23.5, wt: 14.6, h: 11.5 },
  { s: 3.42, t: [64, 6.5, 0], az: P / 2, el: .22, w: 18, h: 13 },
  { s: 3.68, t: [64, 6, 1], az: .16, el: .06, w: 18, wt: 15, h: 12 }, { s: 4, t: [64, 6, 1], az: -.06, el: .05, w: 18, wt: 15, h: 12 },
  { s: 4.5, t: [108, 6.4, -2], az: .12, el: .07, w: 25, wt: 18, h: 14 }, { s: 5.3, t: [108, 6.8, -4], az: -.05, el: .04, w: 21, wt: 16.5, h: 13 },
  { s: 5.85, t: [138, 4.9, 0], tt: [136.6, 5.4, 0], az: -.3, el: .06, w: 25, wt: 17, h: 14.6 }, { s: 6.4, t: [138, 4.9, 0], tt: [140.6, 5.2, 0], az: .05, el: .04, w: 25, wt: 14.2, h: 14.6 },
  { s: 6.75, t: [172, 1.2, 0], az: -.45, el: .5, w: 23, wt: 16, h: 13.2 }, { s: 7.4, t: [172, .8, 0], az: .06, el: .95, w: 20.5, wt: 13.4, h: 14 },
  { s: 7.8, t: [216, 6.6, 0], az: .3, el: .03, w: 12, wt: 8.9, h: 14.4 }, { s: 8.3, t: [216, 6.6, 0], az: .05, el: .02, w: 12, wt: 8.9, h: 14.4 },
  { s: 8.7, t: [244, 5.2, 0], az: -.32, el: .05, w: 18, wt: 14, h: 11 }, { s: 9.15, t: [244, 5.2, 0], az: -.08, el: .04, w: 18, wt: 14, h: 11 },
  { s: 9.55, t: [275, 5.2, 0], az: .3, el: .06, w: 16.5, wt: 14, h: 11 }, { s: 10, t: [275, 5.2, 0], az: .06, el: .04, w: 16.5, wt: 14, h: 11 },
  { s: 10.4, t: [307, 7.2, 1], tt: [307, 9, 1], az: -.3, el: .02, w: 39, wt: 13.6, h: 14, ht: 21.5 }, { s: 10.9, t: [307, 7.2, 1], tt: [307, 9, 1], az: .08, el: .01, w: 38, wt: 13.6, h: 14, ht: 21.5 },
  { s: 11.4, t: [END, 6, -2], az: -.8, el: .12, w: 28, wt: 12.5, h: 15, free: 1 },
  { s: 11.95, ...HERO, t: [END, EYE, 0] }, { s: 13, ...HERO, t: [END, EYE, 0] },
];
let W = 1, H = 1, aspect = 1;
const solve = (k) => {
  if (k.hero) return { ...k, d: D0, ox: 0, oy: 0 };
  const tall = aspect < 1.05, w = tall && k.wt || k.w, h = tall && k.ht || k.h, fy = k.free ? .8 : tall ? .54 : .6;
  return { ...k, t: tall && k.tt || k.t, d: Math.max(w / (2 * TAN * aspect * (tall ? .94 : .84)), h / (2 * TAN * fy)), ox: 0, oy: k.free ? .01 : tall ? -.13 : -.095 };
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

/* ---------- scroll, captions, chapters ---------- */
const sections = [...document.querySelectorAll("main > section")].map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b }));
const caps = [...document.querySelectorAll(".say")].map((e) => { const [a, b] = e.dataset.in.split(" ").map(Number); return { e, a, b }; });
const links = [...document.querySelectorAll(".chap a")].map((e) => ({ e, go: +e.dataset.go, from: +e.dataset.from }));
const measure = () => { for (const s of sections) { s.top = s.e.offsetTop; s.h = s.e.offsetHeight; } };
const stop = () => {
  const y = scrollY; let r = sections[0];
  for (const s of sections) if (y >= s.top) r = s;
  const last = r === sections.at(-1), h = last ? Math.max(1, r.h - innerHeight) : r.h;
  return mix(r.a, r.b, clamp((y - r.top) / h));
};
const goTo = (s, smooth = true) => {
  const r = sections.find((q) => s >= q.a && s <= q.b) || sections.at(-1), h = r === sections.at(-1) ? r.h - innerHeight : r.h;
  // long trips cut instead of racing through the whole set
  const y = r.top + h * (s - r.a) / (r.b - r.a), long = Math.abs(y - scrollY) > innerHeight * 5;
  scrollTo({ top: y, behavior: smooth && !long ? "smooth" : "instant" }); if (long) S = stop();
};

let S = 0, want = 0, running = false, last = 0, px = 0, py = 0, tx = 0, ty = 0, dirty = 3, live = true;
const wake = () => { dirty = Math.max(dirty, 2); if (!running && live && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
const dusk = col(C.dark), day = col(C.sky), sky = new T.Color();

let current = null;
function captions(s) {
  for (const c of caps) { const on = s >= c.a && s <= c.b; if (on !== c.on) c.e.classList.toggle("on", c.on = on); }
  let cur = links[0]; for (const l of links) if (s >= l.from) cur = l;
  if (cur !== current) for (const l of links) (current = cur) === l ? l.e.setAttribute("aria-current", "true") : l.e.removeAttribute("aria-current");
  root.classList.toggle("poster", s < .1); root.classList.toggle("dark", s > 1.25 && s < 11.3);
}
function draw(s) {
  const v = at(s), calm = s < .06 || s > 11.95 ? .35 : 1;
  const az = v.az + px * .035 * calm, el = v.el - py * .02 * calm, d = v.d;
  cam.position.set(v.t.x + d * Math.sin(az) * Math.cos(el), Math.max(.8, v.t.y + d * Math.sin(el)), v.t.z + d * Math.cos(az) * Math.cos(el));
  cam.lookAt(v.t); cam.setViewOffset(W, H, -v.ox * W, -v.oy * H, W, H); cam.updateProjectionMatrix();
  const lit = Math.max(1 - ease(1, 1.45, s), ease(11.05, 11.5, s)), film = ease(4.1, 4.5, s) * (1 - ease(5.3, 5.7, s));
  sky.copy(dusk).lerp(day, Math.max(1 - ease(.9, 1.3, s), ease(11.2, 11.6, s))); scene.background.copy(sky); scene.fog.color.copy(sky);
  scene.fog.near = d * 1.2 + mix(4, 40, lit); scene.fog.far = d * 1.2 + mix(55, 120, lit);
  hemi.intensity = mix(mix(.95, .22, film), 2.5, lit); sun.intensity = mix(mix(1.9, .1, film), 1.9, lit); beamMat.uniforms.o.value = film;
  const behind = s > 1.2 && s < 3.3 ? -1 : 1;
  sun.target.position.set(v.t.x, 0, 0); sun.position.set(v.t.x - 15, 30, 32 * mix(1, behind, ease(1.2, 1.5, s)));
  front.group.visible = setFront.visible = s < 3.1; back.group.visible = setBack.visible = s > 11;
  wall.visible = s > .7 && s < 3.1; wall.position.y = ease(1.95, 2.35, s) * 19;
  const show = [ease(.02, .16, s), 1 - ease(11.86, 11.95, s)];
  [front, back].forEach((q, i) => q.letters.forEach((l) => l.sticks.forEach((k) => { k.scale.x = k.scale.z = Math.max(.001, show[i]); k.visible = show[i] > .01; })));
  // on phones the hanging letters rise out of the way while the wall is read
  const up = aspect < 1.05 ? ease(1.15, 1.5, s) * (1 - ease(1.98, 2.35, s)) * 16 : 0;
  for (const l of front.letters) if (l.hang) { l.g.position.y = l.y + up; for (const k of l.sticks) k.position.y = l.y - .4 + up; }
  manMat.color.setScalar(mix(.55, 1, lit));
  moveSlips(s); movePassages(s);
  if (filmMat.map !== blank) filmMat.map.offset.y = mix(1 - filmMat.map.repeat.y, 0, ease(4.55, 5.5, s) * .92);
  movePins(s);
  const u = ease(7.55, 8.1, s); hinge[1].rotation.x = mix(-2.9, 0, u); hinge[2].rotation.x = mix(2.85, 0, ease(7.75, 8.2, s));
  const roll = ease(8.35, 9.15, s); loop.position.set(mix(10, -6.6, roll), 2.8, 3.2); loop.rotation.z = (10 - loop.position.x) / 2.8;
  const sp = ease(9.45, 9.95, s); tiles[0].position.set(mix(1, -4.6, sp), 2.35, 2.6); tiles[1].position.set(mix(1.4, 4.4, sp), 2.35, 2.2); tiles[0].rotation.set(-.12, .12 * sp, 0); tiles[1].rotation.set(-.12, -.12 * sp, 0);
  for (const g of stops) g.visible = lite ? Math.abs(g.position.x - v.t.x) < 34 : Math.abs(g.position.x - cam.position.x) < 58;
  if (lite) { const step = Math.floor(s * 4); if (step !== shadowAt || Math.abs(v.t.x - shadowX) > 10 || settle) { renderer.shadowMap.needsUpdate = true; shadowX = v.t.x; shadowAt = step; } }
  renderer.render(scene, cam);
}
const stops = [lw, se, dl, geo, uf, ll, sq, early];
let shadowAt = -1, shadowX = 1e9, settle = true;
// if frames still come slowly, trade sharpness for smoothness, one step at a time
const low = Math.min(devicePixelRatio, 1); let ratio = Math.min(devicePixelRatio, lite ? 1.5 : 1.75), slow = 0, seen = 0;
function pace(ms) {
  if (ms > 400 || ++seen < 12) return;
  slow = mix(slow, Math.min(ms, 100), .1);
  if (slow > 21 && ratio > low) { ratio = Math.max(low, ratio - .25); renderer.setPixelRatio(ratio); slow = 14; seen = 0; }
  else if (slow > 40 && lite && sun.castShadow) { sun.castShadow = false; slow = 14; seen = 0; }
}
const spring = (dt) => {
  let busy = false;
  for (const p of [front, back]) for (const l of p.letters) {
    if (Math.abs(l.rx) + Math.abs(l.vx) + Math.abs(l.rz) + Math.abs(l.vz) < .0008) { l.g.rotation.set(0, 0, 0); l.rx = l.vx = l.rz = l.vz = 0; continue; }
    l.vx += (-150 * l.rx - 7 * l.vx) * dt; l.vz += (-150 * l.rz - 7 * l.vz) * dt; l.rx += l.vx * dt; l.rz += l.vz * dt;
    l.g.rotation.set(l.hang ? -l.rx : l.rx, 0, l.rz); busy = true;
  }
  return busy;
};
function frame(now) {
  pace(now - last);
  const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
  want = stop(); const f = 1 - Math.exp(-dt * (lite ? 16 : 9));
  S = Math.abs(want - S) < .0004 ? want : mix(S, want, f);
  px = Math.abs(tx - px) < .002 ? tx : mix(px, tx, f * .6); py = Math.abs(ty - py) < .002 ? ty : mix(py, ty, f * .6);
  const busy = spring(dt);
  for (let i = waiting.length; i--;) if (S > waiting[i].at - 2.2) waiting.splice(i, 1)[0].go();
  settle = S === want; captions(S); draw(S);
  if (dirty > 0) dirty--;
  if (live && !document.hidden && (S !== want || px !== tx || py !== ty || busy || dirty)) requestAnimationFrame(frame); else running = false;
}

/* ---------- size and input ---------- */
let sizeW = 0, sizeH = 0;
function resize() {
  const w = root.clientWidth, h = canvas.clientHeight || innerHeight; measure();
  if (w === sizeW && h === sizeH) return wake();
  sizeW = W = w; sizeH = H = h; aspect = w / h;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  cam.aspect = aspect; path = keys.map(solve); hang(aspect < 1.05); if (aspect < 1.05) { phone.position.set(-5.4, 0, -4.6); phone.scale.setScalar(1.12); } else { phone.position.set(-10, 0, -5); phone.scale.setScalar(1); } posters.forEach((p) => p.build(aspect)); wake();
}
const pick = new T.Raycaster(), pt = new T.Vector2(); let over = null;
const letterAt = (e) => {
  const p = S < 1.2 ? front : S > 11.4 ? back : null; if (!p) return null;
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
  const c = live && caps.find((q) => q.e.contains(e.target)); if (c && !c.e.classList.contains("on")) { goTo(clamp((c.a + c.b) / 2, 0, 13), false); S = want = stop(); captions(S); wake(); }
});
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.readFlat(); });

export function setLive(on) { live = on; if (on) { sizeW = 0; resize(); } }
export const debug = { goTo, stop, jump(s) { goTo(s, false); S = want = stop(); captions(S); draw(S); return S; }, info: renderer.info };

measure(); resize(); S = stop(); captions(S); draw(S);
root.classList.add("ready");
const id = location.hash && document.querySelector(`.chap a[href="${CSS.escape(location.hash).replace("\\#", "#")}"]`);
if (id) { goTo(+id.dataset.go, false); S = stop(); }
wake();
// phones: build every shader now and fetch the pictures in order while the front is being looked at, not in the middle of a scroll
if (lite) {
  renderer.compileAsync(scene, cam).catch(() => {});
  setTimeout(async () => { waiting.sort((a, b) => a.at - b.at); while (waiting.length) await waiting.shift().go(); }, 600);
}
