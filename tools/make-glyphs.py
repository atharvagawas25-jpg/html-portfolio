"""Turn the display font's letters into outlines the 3D scene can cut from foam.
Run: python tools/make-glyphs.py   (needs fonttools and brotli). Writes js/glyphs.js."""
import json, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

root = pathlib.Path(__file__).resolve().parent.parent
font = TTFont(root / "fonts/big-shoulders-900.woff2")
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()

def contours(ch):
    pen = DecomposingRecordingPen(glyphs); glyphs[cmap[ord(ch)]].draw(pen)
    out, cur = [], []
    for op, a in pen.value:
        if op == "moveTo": cur = [a[0]]
        elif op == "lineTo": cur.append(a[0])
        elif op == "qCurveTo":
            p0, offs, end = cur[-1], a[:-1], a[-1]
            for i, c in enumerate(offs):
                e = end if i == len(offs) - 1 else ((c[0]+offs[i+1][0])/2, (c[1]+offs[i+1][1])/2)
                for t in (.2, .4, .6, .8, 1):
                    cur.append(tuple((1-t)**2*p0[k] + 2*t*(1-t)*c[k] + t*t*e[k] for k in (0, 1)))
                p0 = e
        elif op == "curveTo":
            p0, (c1, c2, e) = cur[-1], a
            for i in range(1, 9):
                t = i/8
                cur.append(tuple((1-t)**3*p0[k]+3*t*(1-t)**2*c1[k]+3*t*t*(1-t)*c2[k]+t**3*e[k] for k in (0, 1)))
        elif op in ("closePath", "endPath"):
            if cur[0] == cur[-1]: cur.pop()
            out.append(cur)
    return out

area = lambda p: sum(p[i-1][0]*p[i][1] - p[i][0]*p[i-1][1] for i in range(len(p))) / 2
data = {}
for ch in "ATHRVGWSNKYOU":
    cs = contours(ch)
    xs = [x for c in cs for x, _ in c]; ys = [y for c in cs for _, y in c]
    x0, y0, w, h = min(xs), min(ys), max(xs)-min(xs), max(ys)-min(ys)
    cs.sort(key=lambda c: -abs(area(c)))
    norm = [[[round((x-x0)/w, 4), round((y-y0)/h, 4)] for x, y in c] for c in cs]
    data[ch] = {"r": round(w/h, 3), "outer": norm[0], "holes": norm[1:]}
(root / "js/glyphs.js").write_text("// Made by tools/make-glyphs.py. Do not edit by hand.\nexport default " + json.dumps(data, separators=(",", ":")) + ";\n")
print({k: (v["r"], len(v["holes"])) for k, v in data.items()})
