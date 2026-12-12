#!/usr/bin/env python3
"""Crop a head-and-shoulders 256x256 portrait from the official 2D agent art.

Source: local/riot-assets/agents/<agent>_full.png (painted full-body art, transparent background).
Output: models/valorant/agents/portraits/<agent>.png unless --out is given.

Head is found with the YuNet face detector (/tmp/face_detection_yunet.onnx). Agents with masks or
helms fall back to an alpha-shape heuristic (neck = narrow row before the shoulders flare). FACE_BOX
holds hand-set boxes for the agents both methods miss (source pixel box, auto-scaled to 256).
"""
import argparse
import os
import sys

import cv2
import numpy as np
from PIL import Image

AGENTS = [
    "astra", "breach", "brimstone", "chamber", "clove", "cypher", "deadlock", "fade", "gekko", "harbor",
    "hush", "iso", "jett", "kayo", "killjoy", "miks", "neon", "omen", "phoenix", "raze", "reyna", "sage",
    "skye", "sova", "tejo", "veto", "viper", "vyse", "waylay", "yoru",
]

MODEL = "/tmp/face_detection_yunet.onnx"
# hand-set boxes in source pixels (x0, y0, x1, y1); used as the final square crop
FACE_BOX = {"vyse": (885, 130, 1205, 450)}
# extra size multiplier / shift in face heights, per agent (dy 0.35 = use the box y0 as is)
TUNE = {"vyse": {"mul": 1.0, "dy": 0.35}}


def yunet(img):
    rgb = img.convert("RGB")
    arr = np.array(rgb)[:, :, ::-1]
    h, w = arr.shape[:2]
    scale = 1600 / max(h, w)
    if scale < 1:
        arr = cv2.resize(arr, (int(w * scale), int(h * scale)))
    hh, ww = arr.shape[:2]
    det = cv2.FaceDetectorYN.create(MODEL, "", (ww, hh), 0.5, 0.3, 5000)
    _, faces = det.detect(arr)
    if faces is None or len(faces) == 0:
        return None
    f = max(faces, key=lambda r: r[2] * r[3])
    x, y, fw, fh = f[:4]
    x, y, fw, fh = x / scale, y / scale, fw / scale, fh / scale
    return (x, y, x + fw, y + fh)


def alpha_head(img):
    a = img.getchannel("A").point(lambda v: 255 if v > 32 else 0)
    bbox = a.getbbox()
    if not bbox:
        return None
    x0, y0, x1, y1 = bbox
    H = y1 - y0
    px = a.load()
    step = 2
    rows = []
    for y in range(y0, y0 + int(H * 0.45), step):
        lo = hi = None
        for x in range(x0, x1, step):
            if px[x, y]:
                if lo is None:
                    lo = x
                hi = x
        if lo is not None:
            rows.append((y, lo, hi))
    if not rows:
        return None
    wid = [r[2] - r[1] for r in rows]
    k = 6
    sm = [sum(wid[max(0, i - k):i + k + 1]) / len(wid[max(0, i - k):i + k + 1]) for i in range(len(wid))]
    limit = int(len(sm) * 0.7)
    peak = max(sm[: max(1, limit // 2)])
    head_h = None
    for i in range(2, limit - 1):
        if sm[i] < peak * 0.62 and sm[i] <= sm[i - 1] and sm[i] <= sm[i + 1]:
            head_h = max(rows[i][0] - rows[0][0], H * 0.10)
            head_rows = rows[:i]
            break
    if head_h is None:
        head_h = H * 0.16
        head_rows = rows[: int(len(rows) * 0.35)]
    cx = (min(r[1] for r in head_rows) + max(r[2] for r in head_rows)) / 2
    return (cx - head_h / 2, rows[0][0] - head_h * 0.08, cx + head_h / 2, rows[0][0] + head_h * 0.92)


def square(box, mul=1.0, dy=0.0, dx=0.0):
    x0, y0, x1, y1 = box
    fh = y1 - y0
    side = max(x1 - x0, fh) * mul
    cx = (x0 + x1) / 2 + dx * fh
    ty = y0 - fh * 0.35 + dy * fh
    return (cx - side / 2, ty, cx + side / 2, ty + side)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="local/riot-assets/agents")
    ap.add_argument("--out", default="models/valorant/agents/portraits")
    ap.add_argument("--size", type=int, default=256)
    ap.add_argument("--mul", type=float, default=1.9)
    ap.add_argument("--only", default="")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    ok = cv2.FaceDetectorYN is not None and os.path.exists(MODEL)
    for ag in [a for a in AGENTS if not args.only or a in args.only.split(",")]:
        src = os.path.join(args.src, ag + "_full.png")
        if not os.path.exists(src):
            print("missing", ag, file=sys.stderr)
            continue
        img = Image.open(src).convert("RGBA")
        tune = TUNE.get(ag, {})
        if ag in FACE_BOX:
            box, how = FACE_BOX[ag], "manual"
        else:
            box, how = None, ""
            if ok:
                box = yunet(img)
                how = "face"
            if box is None:
                box = alpha_head(img)
                how = "alpha"
        if box is None:
            print("no box", ag, file=sys.stderr)
            continue
        bx = square(box, tune.get("mul", args.mul), tune.get("dy", 0.0), tune.get("dx", 0.0))
        bx = (int(round(bx[0])), int(round(bx[1])), int(round(bx[2])), int(round(bx[3])))
        bx = (max(bx[0], 0), max(bx[1], 0), min(bx[2], img.width), min(bx[3], img.height))
        crop = img.crop(bx).resize((args.size, args.size), Image.LANCZOS)
        crop.save(os.path.join(args.out, ag + ".png"), optimize=True)
        print(f"{ag:10s} {how:6s} {bx}")


if __name__ == "__main__":
    main()
