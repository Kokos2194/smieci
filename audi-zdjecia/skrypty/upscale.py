"""Real-ESRGAN x2plus (RRDBNet) on CPU, tiled. Usage: upscale.py weights.pth out_dir img..."""
import sys, os, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image

torch.set_num_threads(os.cpu_count())


class RDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.conv1 = nn.Conv2d(nf, gc, 3, 1, 1)
        s.conv2 = nn.Conv2d(nf + gc, gc, 3, 1, 1)
        s.conv3 = nn.Conv2d(nf + 2 * gc, gc, 3, 1, 1)
        s.conv4 = nn.Conv2d(nf + 3 * gc, gc, 3, 1, 1)
        s.conv5 = nn.Conv2d(nf + 4 * gc, nf, 3, 1, 1)
        s.l = nn.LeakyReLU(0.2, True)

    def forward(s, x):
        x1 = s.l(s.conv1(x))
        x2 = s.l(s.conv2(torch.cat((x, x1), 1)))
        x3 = s.l(s.conv3(torch.cat((x, x1, x2), 1)))
        x4 = s.l(s.conv4(torch.cat((x, x1, x2, x3), 1)))
        x5 = s.conv5(torch.cat((x, x1, x2, x3, x4), 1))
        return x5 * 0.2 + x


class RRDB(nn.Module):
    def __init__(s, nf=64, gc=32):
        super().__init__()
        s.rdb1, s.rdb2, s.rdb3 = RDB(nf, gc), RDB(nf, gc), RDB(nf, gc)

    def forward(s, x):
        return s.rdb3(s.rdb2(s.rdb1(x))) * 0.2 + x


class RRDBNet(nn.Module):
    def __init__(s, num_in_ch=12, nf=64, nb=23, gc=32):
        super().__init__()
        s.conv_first = nn.Conv2d(num_in_ch, nf, 3, 1, 1)
        s.body = nn.Sequential(*[RRDB(nf, gc) for _ in range(nb)])
        s.conv_body = nn.Conv2d(nf, nf, 3, 1, 1)
        s.conv_up1 = nn.Conv2d(nf, nf, 3, 1, 1)
        s.conv_up2 = nn.Conv2d(nf, nf, 3, 1, 1)
        s.conv_hr = nn.Conv2d(nf, nf, 3, 1, 1)
        s.conv_last = nn.Conv2d(nf, 3, 3, 1, 1)
        s.l = nn.LeakyReLU(0.2, True)

    def forward(s, x):
        feat = F.pixel_unshuffle(x, 2)  # scale 2 model
        feat = s.conv_first(feat)
        feat = feat + s.conv_body(s.body(feat))
        feat = s.l(s.conv_up1(F.interpolate(feat, scale_factor=2, mode="nearest")))
        feat = s.l(s.conv_up2(F.interpolate(feat, scale_factor=2, mode="nearest")))
        return s.conv_last(s.l(s.conv_hr(feat)))


def main():
    w, out_dir, *imgs = sys.argv[1:]
    net = RRDBNet()
    sd = torch.load(w, map_location="cpu")
    net.load_state_dict(sd.get("params_ema", sd.get("params", sd)), strict=True)
    net.eval()
    tile, pad = 400, 16
    for p in imgs:
        t0 = time.time()
        img = np.asarray(Image.open(p).convert("RGB")).astype(np.float32) / 255.0
        H, W, _ = img.shape
        x = torch.from_numpy(img).permute(2, 0, 1)[None]
        out = torch.zeros(1, 3, H * 2, W * 2)
        with torch.inference_mode():
            for y0 in range(0, H, tile):
                for x0 in range(0, W, tile):
                    y1, x1 = min(y0 + tile, H), min(x0 + tile, W)
                    ya, xa = max(y0 - pad, 0), max(x0 - pad, 0)
                    yb, xb = min(y1 + pad, H), min(x1 + pad, W)
                    patch = x[:, :, ya:yb, xa:xb]
                    # pixel_unshuffle needs even sizes
                    ph, pw = patch.shape[2] % 2, patch.shape[3] % 2
                    if ph or pw:
                        patch = F.pad(patch, (0, pw, 0, ph), mode="reflect")
                    o = net(patch)
                    oy, ox = (y0 - ya) * 2, (x0 - xa) * 2
                    out[:, :, y0 * 2:y1 * 2, x0 * 2:x1 * 2] = o[:, :, oy:oy + (y1 - y0) * 2, ox:ox + (x1 - x0) * 2]
        arr = (out[0].permute(1, 2, 0).clamp(0, 1).numpy() * 255.0 + 0.5).astype(np.uint8)
        name = os.path.splitext(os.path.basename(p))[0]
        Image.fromarray(arr).save(os.path.join(out_dir, name + ".png"))
        print(name, f"{time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
