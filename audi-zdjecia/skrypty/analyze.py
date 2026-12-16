"""Car masks (rembg) + depth maps (Depth Anything V2) on the originals."""
import sys, os
import numpy as np, onnxruntime as ort
from PIL import Image
from rembg import new_session, remove

I, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
depth = ort.InferenceSession(os.path.join(os.path.dirname(__file__), "models/depth.onnx"),
                             providers=["CPUExecutionProvider"])
seg = new_session("isnet-general-use")
mean, std = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])

for n in range(1, 10):
    im = Image.open(f"{I}/{n}.jpg").convert("RGB")
    W, H = im.size
    x = (np.asarray(im.resize((518, 518), Image.BICUBIC)) / 255.0 - mean) / std
    d = depth.run(None, {"l_x_": x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
    d = np.asarray(Image.fromarray(d.astype(np.float32)).resize((W, H), Image.BICUBIC))
    d = (d - d.min()) / (d.max() - d.min())  # 1 = near, 0 = far
    np.save(f"{OUT}/{n}_depth.npy", d.astype(np.float32))
    Image.fromarray((d * 255).astype(np.uint8)).save(f"{OUT}/{n}_depth.png")
    m = remove(im, session=seg, only_mask=True)
    m.save(f"{OUT}/{n}_mask.png")
    print(n, flush=True)
