from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(r"e:\Projects\yoginee-healthcare")
SRC = ROOT / "source-assets" / "yoginee-original" / "yoginee"
OUT = ROOT / "public" / "assets"

for sub in ["branding", "products", "promotions", "banners"]:
    (OUT / sub).mkdir(parents=True, exist_ok=True)

# 1. Load high-res 3-up print sheet (5073 x 2552) and extract single left panel
sheet = Image.open(SRC / "yoginee hair oil  A8 Size handbill 3.jpg.jpeg").convert("RGB")
panel1 = sheet.crop((0, 0, 1680, 2552))

# 2. Extract unaltered Shri Shailam Ayurvedic Pharmacy emblem
emblem_crop = panel1.crop((105, 85, 455, 435)).resize((400, 400), Image.Resampling.LANCZOS)
emblem_crop.save(OUT / "branding" / "shri-shailam-pharmacy-emblem.png", optimize=True)

# 3. Clean bottle + carton packshot (x=85..920, y=645..2025)
pack_clean = panel1.crop((85, 645, 920, 2025))  # 835 x 1380
# Clean away stray Marathi edge glyphs in the far right sky only (x > 660, y < 220 — clear of comb prongs!)
p_draw = ImageDraw.Draw(pack_clean)
bg_sample = pack_clean.getpixel((795, 260))
p_draw.rectangle((660, 0, 835, 220), fill=bg_sample)

# Primary square packshot on Matte Pearl (#F5F6F3)
canvas_main = Image.new("RGB", (1000, 1000), (245, 246, 243))
p_main = pack_clean.copy()
p_main.thumbnail((880, 880), Image.Resampling.LANCZOS)
canvas_main.paste(p_main, ((1000 - p_main.width) // 2, (1000 - p_main.height) // 2))
canvas_main.save(OUT / "products" / "yoginee-bhringa-hair-oil-main.webp", "WEBP", quality=92)

# Secondary square shot: clean bottle-only closeup from pack_clean
bottle_only = panel1.crop((545, 735, 945, 2015))
canvas_pack = Image.new("RGB", (1000, 1000), (245, 246, 243))
b_resized = bottle_only.copy()
b_resized.thumbnail((860, 860), Image.Resampling.LANCZOS)
canvas_pack.paste(b_resized, ((1000 - b_resized.width) // 2, (1000 - b_resized.height) // 2))
canvas_pack.save(OUT / "products" / "yoginee-bhringa-hair-oil-pack.webp", "WEBP", quality=92)

# 4. Clean dark-botanical product scene from 4.11.26 PM (strictly y=274..658 -> zero clipped text or QR!)
img26 = Image.open(SRC / "WhatsApp Image 2026-11-25 at 4.11.26 PM.jpeg").convert("RGB")
scene26 = img26.crop((10, 274, 536, 658))  # 526 x 384
canvas_bot = Image.new("RGB", (1000, 1000), (14, 48, 30))
s_res = scene26.resize((960, int(960 * scene26.height / scene26.width)), Image.Resampling.LANCZOS)
# Feather top and bottom of s_res into deep emerald background
mask_bot = Image.new("L", s_res.size, 255)
md = ImageDraw.Draw(mask_bot)
for y in range(40):
    a = int(255 * (y / 40))
    md.line([(0, y), (s_res.width, y)], fill=a)
    md.line([(0, s_res.height - 1 - y), (s_res.width, s_res.height - 1 - y)], fill=a)
canvas_bot.paste(s_res, ((1000 - s_res.width) // 2, (1000 - s_res.height) // 2), mask_bot)
canvas_bot.save(OUT / "products" / "yoginee-bhringa-hair-oil-botanical.webp", "WEBP", quality=92)

# 5. Clean Promotional Visuals (no QR codes or phone strips)
img27 = Image.open(SRC / "WhatsApp Image 2026-11-25 at 4.11.27 PM.jpeg").convert("RGB")
# Crop cleanly to lifestyle portrait (x=0..335, y=130..615) — avoids QR & clipped bottle
promo_lifestyle = img27.crop((0, 130, 335, 615)).resize((720, 1040), Image.Resampling.LANCZOS)
promo_lifestyle.save(OUT / "promotions" / "yoginee-lifestyle-haircare.webp", "WEBP", quality=90)

img42 = Image.open(SRC / "WhatsApp Image 2026-11-25 at 4.11.42 PM.jpeg").convert("RGB")
# Crop strictly y=300..692 (full carton + bottle + model hair, zero top text or QR)
promo_ritual = img42.crop((15, 300, 554, 692)).resize((960, 698), Image.Resampling.LANCZOS)
promo_ritual.save(OUT / "promotions" / "yoginee-ritual-showcase.webp", "WEBP", quality=90)

# 6. Wide Desktop Hero Banners (1600 x 600, ~2.67:1) with all-4-sides soft feathering
def feather_mask(size, margin=48):
    w, h = size
    m = Image.new("L", (w, h), 255)
    for y in range(h):
        fy = min(1.0, y / margin, (h - 1 - y) / margin)
        for x in range(w):
            fx = min(1.0, x / margin, (w - 1 - x) / margin)
            m.putpixel((x, y), int(255 * min(fx, fy)))
    return m

def make_desktop_banner(product_img: Image.Image, out_name: str):
    W, H = 1600, 600
    banner = Image.new("RGB", (W, H), (7, 41, 27))
    draw = ImageDraw.Draw(banner)
    for x in range(W):
        t = x / (W - 1)
        r = int(7 + (16 - 7) * t)
        g = int(41 + (61 - 41) * t)
        b = int(27 + (41 - 27) * t)
        draw.line([(x, 0), (x, H)], fill=(r, g, b))

    # Champagne gold ambient glow on right
    halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(halo)
    hdraw.ellipse((940, 40, 1520, 560), fill=(198, 161, 91, 70))
    halo = halo.filter(ImageFilter.GaussianBlur(60))
    banner = Image.alpha_composite(banner.convert("RGBA"), halo)

    p = product_img.copy().convert("RGBA")
    p.thumbnail((640, 510), Image.Resampling.LANCZOS)
    mask = feather_mask(p.size, margin=36)
    px = W - p.width - 90
    py = (H - p.height) // 2
    banner.paste(p, (px, py), mask)
    banner.convert("RGB").save(OUT / "banners" / out_name, "WEBP", quality=92)

make_desktop_banner(pack_clean, "hero-bhringa-desktop.webp")
make_desktop_banner(scene26, "hero-botanical-desktop.webp")

# 7. Mobile Hero Banners (900 x 760)
def make_mobile_banner(product_img: Image.Image, out_name: str):
    W, H = 900, 760
    banner = Image.new("RGB", (W, H), (7, 41, 27))
    draw = ImageDraw.Draw(banner)
    for y in range(H):
        t = y / (H - 1)
        r = int(7 + (16 - 7) * t)
        g = int(41 + (61 - 41) * t)
        b = int(27 + (41 - 27) * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b))
    p = product_img.copy().convert("RGBA")
    p.thumbnail((640, 380), Image.Resampling.LANCZOS)
    mask = feather_mask(p.size, margin=28)
    banner.paste(p, ((W - p.width) // 2, H - p.height - 24), mask)
    banner.save(OUT / "banners" / out_name, "WEBP", quality=90)

make_mobile_banner(pack_clean, "hero-bhringa-mobile.webp")
make_mobile_banner(scene26, "hero-botanical-mobile.webp")

print("Clean assets regenerated.")
