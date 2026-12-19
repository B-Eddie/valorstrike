#!/usr/bin/env python3
"""Rebuild three made ability models that looked off in review (pure python, no deps).

  models/made/veto/chokehold/chokehold.glb    Veto Chokehold  -> ground trap: steel base plate, clamp jaws, violet core
  models/made/breach/aftershock/aftershock.glb Breach Aftershock -> fiery rock burst erupting upward (no orbit rings)
  models/made/fade/prowler/prowler.glb         Fade Prowler     -> hunched shadow beast, one big glowing violet eye, facing -Z

Run: python3 models/made/_build/rebuild_fixes.py
"""
import json, math, os, struct

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

def mat_f(x, y, z):
    return ((1, 0, 0, x), (0, 1, 0, y), (0, 0, 1, z), (0, 0, 0, 1))

def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return ((1, 0, 0, 0), (0, c, -s, 0), (0, s, c, 0), (0, 0, 0, 1))
def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return ((c, 0, s, 0), (0, 1, 0, 0), (-s, 0, c, 0), (0, 0, 0, 1))
def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return ((c, -s, 0, 0), (s, c, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))
def sc_f(x, y, z):
    return ((x, 0, 0, 0), (0, y, 0, 0), (0, 0, z, 0), (0, 0, 0, 1))
def mul(a, b):
    return tuple(tuple(sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)) for i in range(4))
def apply(m, p):
    return (m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2] + m[0][3],
            m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2] + m[1][3],
            m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2] + m[2][3])

class Part:
    def __init__(self):
        self.tris = []          # ((p0,p1,p2), colour)
    def add(self, verts, faces, colour, M=None):
        if faces == () and isinstance(verts, tuple) and len(verts) == 2 and isinstance(verts[1], list):
            verts, faces = verts
        v = [apply(M, p) if M else p for p in verts]
        for a, b, c in faces:
            self.tris.append(((v[a], v[b], v[c]), colour))

def sphere(r=1.0, seg=14, rings=9):
    vs = [(0, r, 0)]
    for i in range(1, rings):
        t = math.pi * i / rings
        for j in range(seg):
            p = 2 * math.pi * j / seg
            vs.append((r * math.sin(t) * math.cos(p), r * math.cos(t), r * math.sin(t) * math.sin(p)))
    vs.append((0, -r, 0))
    fs = []
    for j in range(seg):
        fs.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(rings - 2):
        a = 1 + i * seg; b = a + seg
        for j in range(seg):
            j2 = (j + 1) % seg
            fs.append((a + j, b + j, b + j2)); fs.append((a + j, b + j2, a + j2))
    last = len(vs) - 1
    for j in range(seg):
        fs.append((last, last - seg + (j + 1) % seg, last - seg + j))
    return vs, fs

def cone(r=1.0, h=1.0, seg=10, r2=0.0):
    """Cone / frustum along +Y from y=0 (radius r) to y=h (radius r2)."""
    vs = []
    for j in range(seg):
        p = 2 * math.pi * j / seg
        vs.append((r * math.cos(p), 0, r * math.sin(p)))
    if r2 > 1e-6:
        for j in range(seg):
            p = 2 * math.pi * j / seg
            vs.append((r2 * math.cos(p), h, r2 * math.sin(p)))
        top = None
    else:
        top = len(vs); vs.append((0, h, 0))
    fs = []
    for j in range(seg):
        j2 = (j + 1) % seg
        if top is None:
            fs.append((j, j2, seg + j)); fs.append((j2, seg + j2, seg + j))
        else:
            fs.append((j, j2, top))
    # bottom cap
    c = len(vs); vs.append((0, 0, 0))
    for j in range(seg):
        fs.append((c, (j + 1) % seg, j))
    return vs, fs

def cyl(r=1.0, h=1.0, seg=14, r2=None):
    return cone(r, h, seg, r if r2 is None else r2)

def box(w=1.0, h=1.0, d=1.0):
    x, y, z = w / 2, h / 2, d / 2
    vs = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    fs = [(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0)]
    return vs, fs

def write_glb(path, parts, name):
    """parts: list of (Part, material dict). Flat-shaded, one primitive per material."""
    mats = []
    prims = []
    blob = bytearray()
    def add_acc(data, ctype, typ, cnt, mn=None, mx=None):
        off = len(blob)
        blob.extend(data)
        while len(blob) % 4: blob.append(0)
        acc = {'bufferView': len(bvs), 'componentType': ctype, 'count': cnt, 'type': typ}
        if mn is not None: acc['min'] = mn; acc['max'] = mx
        bvs.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data)})
        accs.append(acc)
        return len(accs) - 1
    bvs, accs = [], []
    for part, mat in parts:
        if not part.tris: continue
        P, N, I = [], [], []
        for (a, b, c), col in part.tris:
            ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
            vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
            nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
            l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
            n = (nx / l, ny / l, nz / l)
            base = len(P)
            P += [a, b, c]; N += [n, n, n]; I += [base, base + 1, base + 2]
        mn = [min(p[k] for p in P) for k in range(3)]; mx = [max(p[k] for p in P) for k in range(3)]
        pa = add_acc(b''.join(struct.pack('<3f', *p) for p in P), 5126, 'VEC3', len(P), mn, mx)
        na = add_acc(b''.join(struct.pack('<3f', *p) for p in N), 5126, 'VEC3', len(N))
        ia = add_acc(b''.join(struct.pack('<H', i) for i in I), 5123, 'SCALAR', len(I))
        mats.append({'name': mat.get('name', 'm'), 'pbrMetallicRoughness': {'baseColorFactor': list(mat['col']) + [1.0], 'metallicFactor': mat.get('metal', 0.2), 'roughnessFactor': mat.get('rough', 0.7)}, 'doubleSided': True})
        prims.append({'attributes': {'POSITION': pa, 'NORMAL': na}, 'indices': ia, 'material': len(mats) - 1})
    while len(blob) % 4: blob.append(0)
    j = {'asset': {'version': '2.0', 'generator': 'valorstrike-made-rebuild'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'name': name, 'mesh': 0}], 'meshes': [{'name': name, 'primitives': prims}], 'materials': mats,
         'accessors': accs, 'bufferViews': bvs, 'buffers': [{'byteLength': len(blob)}]}
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(blob)) + b'BIN\x00' + bytes(blob)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(out)
    tris = sum(len(p.tris) for p, _ in parts)
    print('wrote', os.path.relpath(path, ROOT), tris, 'tris', len(out) // 1024, 'KB')

# ---------------------------------------------------------------- Veto Chokehold: ground trap
def build_chokehold():
    dark = {'name': 'steel_dark', 'col': (0.12, 0.11, 0.17), 'metal': 0.6, 'rough': 0.45}
    steel = {'name': 'steel_mid', 'col': (0.30, 0.29, 0.38), 'metal': 0.6, 'rough': 0.4}
    glow = {'name': 'violet_glow', 'col': (0.72, 0.38, 1.0), 'metal': 0.0, 'rough': 0.3}
    hot = {'name': 'violet_hot', 'col': (0.95, 0.82, 1.0), 'metal': 0.0, 'rough': 0.3}
    base, jaw, core, hotp = Part(), Part(), Part(), Part()
    # hexagonal heavy base plate, 1.9 m across, 0.16 m thick, sitting on the ground (y=0)
    base.add(cyl(0.95, 0.14, 6), (0, 0, 0, 0, 1, 0, 0), dark)
    base.add(cyl(0.74, 0.10, 6), (0, 0, 0, 0, 1, 0, -0.01), steel)
    # six clamp jaws around the core, tips leaning in and over the centre
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 6
        M = mul(rot_y(a), mul(mat_f(0.56, 0.16, 0), mul(rot_z(0.62), sc_f(0.17, 0.72, 0.22))))
        jaw.add(cone(1.0, 1.0, 4, 0.18), (0, 0, 0, 0, 1, 0, 0), steel, M)
        M2 = mul(rot_y(a), mul(mat_f(0.56, 0.16, 0), mul(rot_z(0.95), sc_f(0.07, 0.30, 0.10))))
        jaw.add(cone(1.0, 1.0, 4, 0.0), (0, 0, 0, 0, 1, 0, 0), dark, M2)
        # small cyan-violet lock lights on each jaw foot
        M3 = mul(rot_y(a), mat_f(0.66, 0.16, 0))
        hotp.add(box(0.10, 0.05, 0.05), (0, 0, 0, 0, 1, 0, 0), glow, M3)
    # central emitter dome + glowing ring seam
    core.add(cyl(0.36, 0.22, 12), (0, 0, 0, 0, 1, 0, 0), dark)
    core.add(sphere(0.24, 12, 8), (0, 0, 0, 0, 1, 0, 0), glow, rot_y(0))  # will re-place below
    core.add(sphere(0.24, 12, 8), (0, 0, 0, 0, 1, 0, 0), glow, mat_f(0, 0.30, 0))
    hotp.add(cyl(0.20, 0.06, 12), (0, 0, 0, 0, 1, 0, 0), hot, mat_f(0, 0.50, 0))
    # four stabiliser feet
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        M = mul(rot_y(a), mat_f(0.88, 0.0, 0))
        base.add(box(0.22, 0.10, 0.30), (0, 0, 0, 0, 1, 0, 0), dark, M)
    return [(base, dark), (jaw, steel), (core, glow), (hotp, hot)]

# (the core sphere above is added twice on purpose? no: keep one) -> fixed inside build by using two parts cleanly
def build_chokehold_clean():
    dark = {'name': 'steel_dark', 'col': (0.12, 0.11, 0.17), 'metal': 0.6, 'rough': 0.45}
    steel = {'name': 'steel_mid', 'col': (0.30, 0.29, 0.38), 'metal': 0.6, 'rough': 0.4}
    glow = {'name': 'violet_glow', 'col': (0.72, 0.38, 1.0), 'metal': 0.0, 'rough': 0.3}
    hot = {'name': 'violet_hot', 'col': (0.95, 0.82, 1.0), 'metal': 0.0, 'rough': 0.3}
    I = ((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))
    base, jaw, core, hotp = Part(), Part(), Part(), Part()
    base.add(cyl(0.95, 0.14, 6), (), dark, I)
    base.add(cyl(0.74, 0.10, 6), (), steel, mat_f(0, 0.14, 0))
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 6
        M = mul(rot_y(a), mul(mat_f(0.56, 0.24, 0), mul(rot_z(0.62), sc_f(0.17, 0.72, 0.22))))
        jaw.add(cone(1.0, 1.0, 4, 0.18), (), steel, M)
        M2 = mul(rot_y(a), mul(mat_f(0.56, 0.24, 0), mul(rot_z(0.95), sc_f(0.07, 0.30, 0.10))))
        jaw.add(cone(1.0, 1.0, 4, 0.0), (), dark, M2)
        hotp.add(box(0.10, 0.05, 0.05), (), glow, mul(rot_y(a), mat_f(0.66, 0.16, 0)))
    core.add(cyl(0.36, 0.24, 12), (), dark, mat_f(0, 0.14, 0))
    core.add(sphere(0.24, 14, 9), (), glow, mat_f(0, 0.46, 0))
    hotp.add(cyl(0.13, 0.05, 12), (), hot, mat_f(0, 0.67, 0))
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        base.add(box(0.22, 0.10, 0.30), (), dark, mul(rot_y(a), mat_f(0.88, 0.0, 0)))
    return [(base, dark), (jaw, steel), (core, glow), (hotp, hot)]

# ---------------------------------------------------------------- Breach Aftershock: burst out of the ground/wall
def build_aftershock():
    earth = {'name': 'earth_dark', 'col': (0.16, 0.11, 0.08), 'metal': 0.0, 'rough': 0.95}
    rock = {'name': 'rock_mid', 'col': (0.34, 0.25, 0.18), 'metal': 0.0, 'rough': 0.9}
    fire = {'name': 'fire_orange', 'col': (1.0, 0.42, 0.08), 'metal': 0.0, 'rough': 0.5}
    hot = {'name': 'fire_hot', 'col': (1.0, 0.86, 0.48), 'metal': 0.0, 'rough': 0.4}
    white = {'name': 'fire_white', 'col': (1.0, 0.97, 0.82), 'metal': 0.0, 'rough': 0.4}
    I = ((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))
    ring, burst, core, sparks = Part(), Part(), Part(), Part()
    # broken earth crater rim (jagged chunks pointing out and up, not a flat disc)
    for i in range(11):
        a = i * 2 * math.pi / 11 + (0.2 if i % 2 else 0)
        d = 0.62 + 0.12 * math.sin(i * 2.3)
        M = mul(rot_y(-a), mul(mat_f(math.cos(a) * d, 0.0, math.sin(a) * d), mul(rot_z(0.5 + 0.25 * math.sin(i * 1.7)), mul(rot_y(i * 0.9), sc_f(0.26 + 0.08 * math.cos(i * 1.3), 0.62 + 0.22 * math.sin(i * 2.1), 0.22)))))
        ring.add(cone(1.0, 1.0, 5, 0.25), (), rock if i % 2 else earth, M)
    # fissure shards: dark rock slabs leaning outward from the centre
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.35
        M = mul(rot_y(-a), mul(mat_f(math.cos(a) * 0.42, 0.02, math.sin(a) * 0.42), mul(rot_z(0.95), sc_f(0.11, 0.9, 0.30))))
        ring.add(cone(1.0, 1.0, 4, 0.0), (), earth, M)
    # the burst: nested jagged flame cones erupting upward, tallest in the middle (about 2.3 m)
    for i in range(7):
        a = i * 2 * math.pi / 7 + 0.15
        h = 1.35 + 0.45 * math.sin(i * 1.9 + 0.4)
        rr = 0.46 + 0.12 * math.cos(i * 1.3)
        M = mul(rot_y(-a), mul(mat_f(math.cos(a) * 0.24, 0.05, math.sin(a) * 0.24), mul(rot_z(0.22 + 0.10 * math.sin(i * 2.0)), mul(rot_x(0.10 * math.cos(i * 3.1)), sc_f(rr, h, rr)))))
        burst.add(cone(1.0, 1.0, 6, 0.08), (), fire if i % 2 else hot, M)
    core.add(cone(0.62, 2.35, 8, 0.04), (), core_col := {'name': 'fire_core', 'col': (1.0, 0.72, 0.28), 'metal': 0.0, 'rough': 0.4}, I)
    core.add(cone(0.36, 2.05, 7, 0.02), (), hot, mat_f(0.02, 0.12, -0.02))
    core.add(cone(0.20, 1.7, 6, 0.0), (), white, mat_f(-0.03, 0.25, 0.03))
    # flying rock / ember shards thrown out of the burst
    for i in range(14):
        a = i * 2.39996
        r = 0.55 + 0.42 * ((i * 7) % 5) / 4.0
        y = 0.65 + 1.3 * ((i * 3) % 7) / 6.0
        s = 0.07 + 0.07 * ((i * 5) % 4) / 3.0
        M = mul(rot_y(a * 1.7), mul(mat_f(math.cos(a) * r, y, math.sin(a) * r), mul(rot_z(a * 2.0), mul(rot_x(a), sc_f(s * 1.6, s, s * 1.2)))))
        (sparks if i % 3 == 0 else ring).add(cone(1.0, 1.0, 4, 0.35), (), hot if i % 3 == 0 else rock, M)
    return [(ring, rock), (burst, fire), (core, core_col), (sparks, hot)]

# ---------------------------------------------------------------- Fade Prowler: hunched shadow beast, one glowing eye, faces -Z
def build_prowler():
    ink = {'name': 'shadow_ink', 'col': (0.085, 0.05, 0.16), 'metal': 0.0, 'rough': 0.95}
    ink2 = {'name': 'shadow_violet', 'col': (0.24, 0.13, 0.42), 'metal': 0.0, 'rough': 0.85}
    fringe = {'name': 'shadow_fringe', 'col': (0.36, 0.16, 0.62), 'metal': 0.0, 'rough': 0.7}
    eye = {'name': 'eye_glow', 'col': (0.86, 0.35, 1.0), 'metal': 0.0, 'rough': 0.25}
    eye_w = {'name': 'eye_hot', 'col': (1.0, 0.92, 1.0), 'metal': 0.0, 'rough': 0.25}
    tooth = {'name': 'tooth', 'col': (0.86, 0.82, 0.96), 'metal': 0.0, 'rough': 0.6}
    I = ((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))
    body, crest, face, glow = Part(), Part(), Part(), Part()
    # hunched torso: heavy chest low in front (-Z), arched back rising behind (+Z)
    body.add(sphere(1.0, 16, 10), (), ink, mul(mat_f(0, 0.50, -0.05), sc_f(0.34, 0.30, 0.56)))
    body.add(sphere(1.0, 16, 10), (), ink, mul(mat_f(0, 0.62, 0.38), sc_f(0.31, 0.30, 0.40)))
    body.add(sphere(1.0, 14, 9), (), ink2, mul(mat_f(0, 0.40, -0.48), sc_f(0.27, 0.25, 0.30)))
    # head thrust forward and down, long snout with teeth
    body.add(sphere(1.0, 14, 9), (), ink, mul(mat_f(0, 0.42, -0.72), sc_f(0.24, 0.22, 0.26)))
    body.add(sphere(1.0, 12, 8), (), ink2, mul(mat_f(0, 0.34, -0.98), sc_f(0.14, 0.11, 0.19)))
    for i in range(6):
        s = 1 if i % 2 else -1
        face.add(cone(0.04, 0.15, 4, 0.0), (), tooth, mul(mat_f(s * 0.075, 0.22, -1.10 - 0.02 * (i // 2)), rot_x(math.pi + 0.15)))
    for i in range(4):
        s = 1 if i % 2 else -1
        face.add(cone(0.032, 0.11, 4, 0.0), (), tooth, mul(mat_f(s * 0.06, 0.32, -1.20), rot_x(0.2)))
    # ONE big glowing violet eye on the face front (slightly above the snout) + hot pupil
    glow.add(sphere(0.12, 16, 10), (), eye, mul(mat_f(0, 0.52, -1.19), sc_f(1.0, 0.92, 0.5)))
    glow.add(sphere(0.06, 12, 8), (), eye_w, mat_f(0, 0.52, -1.265))
    # brow ridge shadowing the eye
    body.add(sphere(1.0, 12, 8), (), ink2, mul(mat_f(0, 0.66, -1.06), sc_f(0.20, 0.055, 0.11)))
    # ragged spines/fringe along the hunched back and shoulders
    for i in range(9):
        z = 0.72 - i * 0.18
        h = 0.40 + 0.14 * math.sin(i * 1.9)
        s = 1 if i % 2 else -1
        crest.add(cone(0.075, h, 5, 0.0), (), fringe if i % 3 else ink2, mul(mat_f(s * 0.10 * (1 - i * 0.06), 0.80 - i * 0.03, z), mul(rot_x(0.55 + 0.2 * i * 0.1), rot_z(s * 0.35))))
    for s in (-1, 1):
        for j in range(3):
            crest.add(cone(0.06, 0.46 + 0.1 * j, 5, 0.0), (), fringe, mul(mat_f(s * 0.30, 0.64, 0.12 + j * 0.18), rot_z(s * (1.0 + 0.18 * j))))
    # four long thin legs (prowler crouch) with clawed feet
    for s in (-1, 1):
        for (zz, l) in ((-0.40, 0.42), (0.42, 0.55)):
            body.add(cyl(0.075, l, 6, 0.045), (), ink, mul(mat_f(s * 0.28, 0.02, zz), rot_z(s * -0.35)))
            face.add(cone(0.065, 0.22, 4, 0.0), (), tooth, mul(mat_f(s * 0.52, 0.02, zz - 0.05), rot_x(-1.3)))
    # tail: low whip of shadow curling up behind
    for i in range(5):
        t = i / 4.0
        crest.add(cone(0.085 - t * 0.05, 0.34, 5, 0.02), (), ink2 if i % 2 else fringe, mul(mat_f(0.0, 0.42 + 0.12 * math.sin(t * 2.2), 0.72 + t * 0.42), mul(rot_x(1.35 + t * 0.35), rot_y(t * 0.4))))
    return [(body, ink), (crest, fringe), (face, tooth), (glow, eye)]

if __name__ == '__main__':
    write_glb(os.path.join(ROOT, 'models/made/veto/chokehold/chokehold.glb'), build_chokehold_clean(), 'chokehold')
    write_glb(os.path.join(ROOT, 'models/made/breach/aftershock/aftershock.glb'), build_aftershock(), 'aftershock')
    write_glb(os.path.join(ROOT, 'models/made/fade/prowler/prowler.glb'), build_prowler(), 'prowler')
