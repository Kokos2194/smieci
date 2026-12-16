"""WB + square crop + depth-aware gentle background blur + golden-hour grades.
Usage: process.py ORIG_DIR UP_DIR AN_DIR OUT_DIR [nums...]"""
import sys, os
import numpy as np, cv2
from PIL import Image

ORIG, UP, AN, OUT = sys.argv[1:5]
NUMS = [int(a) for a in sys.argv[5:]] or list(range(1, 10))
SCALE = 2

# kind, crop offset (original px; y0 for portrait, x0 for landscape), max blur sigma @ output res, sun (x,y)
CFG = {
    1: ("ext", 165, 5, (0.92, 0.30)),
    2: ("ext", 185, 5, (0.95, 0.15)),
    3: ("ext", 60, 5, (0.08, 0.25)),
    4: ("ext", 190, 5, (0.88, 0.35)),
    5: ("int", 350, 5, (0.55, -0.05)),
    6: ("int", 400, 5, (0.65, -0.05)),
    7: ("int", 400, 5, (0.50, -0.05)),
    8: ("wheel", 150, 13, (0.95, -0.05)),
    9: ("ext", 210, 5, (0.92, 0.10)),
}

GRADES = {
    "0_neutralna": None,
    "A_zlota_subtelna": dict(warm=0.55, glow=0.10, cool=0.35, sat=1.05, fade=0.015),
    "B_zlota_lekka": dict(warm=0.35, glow=0.07, cool=0.25, sat=1.03, fade=0.01),
    "C_zloto_chlodne_cienie": dict(warm=0.50, glow=0.08, cool=1.0, sat=1.04, fade=0.02),
    "D_ledwie_musnieta": dict(warm=0.20, glow=0.05, cool=0.30, sat=1.02, fade=0.0),
}


def to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def lum(x):
    return x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722


def wb_gains(orig, mask, kind):
    a = orig.astype(np.float32) / 255
    L, s = a.mean(2), a.max(2) - a.min(2)
    if kind in ("ext", "wheel"):  # neutralise the snow
        sel = (L > 0.3) & (L < 0.97) & (s < 0.3) & (mask < 0.5)
        sel[: int(a.shape[0] * 0.65)] = False  # bottom of frame = snow
        strength = 0.78
    else:  # interiors: neutral grey upholstery
        sel = (s < 0.15) & (L > 0.1) & (L < 0.9)
        strength = 0.8
    m = to_lin(a[sel]).mean(0)
    g = m.mean() / m
    g = g / lum(g[None])[0]  # keep exposure
    return 1 + (g - 1) * strength


def blur_stack(img, sigma_map, smax):
    levels = np.linspace(0, smax, 7)
    out = np.zeros_like(img)
    idx = np.clip(sigma_map / levels[1], 0, len(levels) - 1)
    for i, s in enumerate(levels):
        w = np.clip(1 - np.abs(idx - i), 0, 1)
        if w.max() == 0:
            continue
        b = img if s == 0 else cv2.GaussianBlur(img, (0, 0), s)
        out += b * w[..., None]
    return out


def grade(x, sun, warm, glow, cool, sat, fade):
    """x: display-space float RGB 0..1."""
    H, W, _ = x.shape
    L = lum(x)
    hi = smooth(0.2, 1.0, L)[..., None]
    tint = np.array([0.12, 0.035, -0.13]) * warm
    x = x * (1 + tint * (0.35 + 0.65 * hi))
    sh = (1 - smooth(0.0, 0.45, L))[..., None]
    x = x + cool * sh * np.array([-0.012, 0.004, 0.02])
    # low, soft sun glow (screen blend)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d2 = ((xx / W - sun[0]) ** 2 + (yy / H - sun[1]) ** 2)
    g = glow * np.exp(-d2 / (2 * 0.5 ** 2))[..., None] * np.array([1.0, 0.70, 0.36])
    x = 1 - (1 - np.clip(x, 0, 1)) * (1 - g)
    # saturation
    L = lum(x)[..., None]
    x = L + (x - L) * sat
    # gentle S-curve + black lift
    x = np.clip(x, 0, 1)
    x = x + 0.06 * (x - 0.5) * (1 - np.abs(2 * x - 1))
    x = fade + x * (1 - fade)
    # light vignette
    r2 = ((xx / W - 0.5) ** 2 + (yy / H - 0.5) ** 2) / 0.5
    x = x * (1 - 0.10 * smooth(0.25, 1.0, r2))[..., None]
    return np.clip(x, 0, 1)


os.makedirs(OUT, exist_ok=True)
for n in NUMS:
    kind, off, smax, sun = CFG[n]
    orig = np.asarray(Image.open(f"{ORIG}/{n}.jpg").convert("RGB"))
    H, W, _ = orig.shape
    mask = np.asarray(Image.open(f"{AN}/{n}_mask.png")).astype(np.float32) / 255
    depth = np.load(f"{AN}/{n}_depth.npy")
    g = wb_gains(orig, mask, kind)

    side = min(H, W)
    if H > W:
        box = (0, off, side, off + side)
    else:
        box = (off, 0, off + side, side)
    x0, y0, x1, y1 = box
    mask, depth = mask[y0:y1, x0:x1], depth[y0:y1, x0:x1]

    up = Image.open(f"{UP}/{n}.png").convert("RGB")
    img = np.asarray(up.crop(tuple(v * SCALE for v in box))).astype(np.float32) / 255
    S = img.shape[0]
    lin = to_lin(img) * g
    disp = to_srgb(lin).astype(np.float32)

    # depth-aware blur map
    if kind == "ext":
        car = mask > 0.5
        f = np.percentile(depth[car], 10)
        mask = mask * smooth(f - 0.15, f - 0.05, depth)  # drop far junk caught by the matte
        t = np.clip((f - 0.02 - depth) / 0.30, 0, 1)
    elif kind == "wheel":
        f = np.percentile(depth, 45)
        t = np.clip((f - depth) / 0.35, 0, 1)
    else:
        f = np.percentile(depth, 55)
        t = np.clip((f - depth) / 0.35, 0, 1)
    sig = smax * t ** 0.8
    sig = cv2.resize(sig.astype(np.float32), (S, S), interpolation=cv2.INTER_LINEAR)
    sig = cv2.GaussianBlur(sig, (0, 0), 6)
    blurred = blur_stack(disp, sig, smax)
    if kind == "ext":
        m = cv2.resize(mask.astype(np.float32), (S, S), interpolation=cv2.INTER_LINEAR)
        m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]
        blurred = blurred * (1 - m) + disp * m

    for name, p in GRADES.items():
        res = blurred if p is None else grade(blurred, sun, **p)
        d = f"{OUT}/{name}"
        os.makedirs(d, exist_ok=True)
        Image.fromarray((np.clip(res, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
            f"{d}/audi_{n}.jpg", quality=95, subsampling=0, dpi=(300, 300))
    print(n, "gains", g.round(3), flush=True)
