#!/usr/bin/env python3
"""Generate Ma Motors app icons/splash from the logo.svg motif.

public/app-logo.jpg is corrupt, so the icon is drawn from the vector motif in
public/logo.svg: dark navy disc, cyan ring, stylised cyan "M" wings.
Run: python3 scripts/generate-icons.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DARK = (2, 6, 23)        # slate-950 #020617
CYAN = (6, 182, 212)     # #06b6d4
CYAN_L = (34, 211, 238)  # #22d3ee
WHITE = (255, 255, 255)


def draw_logo(size, pad_ratio=0.0, bg=None):
    """Logo disc centred on a square canvas; pad_ratio insets the disc."""
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), bg if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = S * pad_ratio
    box = [pad, pad, S - pad, S - pad]
    d.ellipse(box, fill=DARK + (255,))
    w = max(2, int(S * 0.016))
    d.ellipse(box, outline=CYAN + (255,), width=w)
    inner = [pad + S * 0.035, pad + S * 0.035, S - pad - S * 0.035, S - pad - S * 0.035]
    d.ellipse(inner, outline=CYAN_L + (160,), width=max(1, int(S * 0.006)))
    # "M" wings polygon from logo.svg (viewBox 200), scaled into disc area
    pts_svg = [(64, 88), (78, 48), (92, 78), (100, 62), (108, 78), (122, 48),
               (136, 88), (124, 88), (115, 65), (104, 85), (96, 85), (85, 65),
               (76, 88)]
    span = S - 2 * pad
    pts = [(pad + x / 200 * span, pad + (y - 6) / 200 * span) for x, y in pts_svg]
    d.polygon(pts, fill=CYAN_L + (255,))
    # headlight jewel
    cx, cy = pad + 100 / 200 * span, pad + 82 / 200 * span
    r = span * 0.028
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=WHITE + (255,))
    r2 = r * 0.55
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=CYAN_L + (255,))
    # MA MOTORS text
    try:
        font = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(span * 0.075))
    except Exception:
        font = ImageFont.load_default()
    text = "MA MOTORS"
    tb = d.textbbox((0, 0), text, font=font)
    tw = tb[2] - tb[0]
    d.text(((S - tw) / 2 - tb[0], pad + span * 0.60), text, font=font, fill=WHITE + (255,))
    return img.resize((size, size), Image.LANCZOS)


def save(img, *parts):
    path = os.path.join(ROOT, *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print("wrote", os.path.relpath(path, ROOT), img.size)


def main():
    # PWA / web icons (opaque dark background so maskable looks right)
    for name, size, pad in [("pwa-192x192.png", 192, 0.02),
                            ("pwa-512x512.png", 512, 0.02),
                            ("pwa-maskable-512x512.png", 512, 0.14),
                            ("apple-touch-icon.png", 180, 0.02),
                            ("logo.png", 512, 0.02)]:
        save(draw_logo(size, pad, bg=DARK + (255,)), "public", name)
    # Android launcher mipmaps
    for density, size in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96),
                          ("xxhdpi", 144), ("xxxhdpi", 192)]:
        icon = draw_logo(size, 0.0, bg=DARK + (255,))
        save(icon, "android/app/src/main/res", f"mipmap-{density}", "ic_launcher.png")
        save(icon, "android/app/src/main/res", f"mipmap-{density}", "ic_launcher_round.png")
        fg = draw_logo(size * 2, 0.18)  # adaptive foreground, transparent
        save(fg, "android/app/src/main/res", f"mipmap-{density}", "ic_launcher_foreground.png")
    # Splash screens: logo centred on dark background
    for folder, (w, h) in {
        "drawable": (480, 800),
        "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280), "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920),
        "drawable-land-mdpi": (480, 320), "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720), "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1280),
    }.items():
        img = Image.new("RGBA", (w, h), DARK + (255,))
        logo_size = int(min(w, h) * 0.55)
        logo = draw_logo(logo_size, 0.0)
        img.alpha_composite(logo, ((w - logo_size) // 2, (h - logo_size) // 2))
        save(img.convert("RGB"), "android/app/src/main/res", folder, "splash.png")
    # Windows icon source
    save(draw_logo(512, 0.02, bg=DARK + (255,)), "android/icon-src", "icon-512.png")


if __name__ == "__main__":
    main()
