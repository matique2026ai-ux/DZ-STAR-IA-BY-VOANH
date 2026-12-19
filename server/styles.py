"""Catalogue des styles d'images proposés à l'utilisatrice.

Chaque style : groupe, libellé arabe, libellé français, directive de
prompt en anglais. Aucun artiste vivant n'est nommé ; que des
descripteurs de style. Le look « traditionnel algérien » historique est
un choix parmi d'autres, jamais forcé.
"""
from __future__ import annotations

# groupe -> (libellé arabe, libellé français)
GROUPES = {
    "photo": ("📷 تصوير", "📷 Photographie"),
    "peinture": ("🎨 رسم ولوحات", "🎨 Peinture & dessin"),
    "animation": ("🎬 أنيميشن وكرتون", "🎬 Animation & cartoon"),
    "imaginaire": ("🐉 خيال", "🐉 Imaginaire"),
    "design": ("🧩 تصميم", "🧩 Design"),
}

# clé -> (groupe, arabe, français, directive prompt EN)
STYLES: dict[str, tuple[str, str, str, str]] = {
    # ————— Photographie —————
    "realiste": ("photo", "واقعي فوتوغرافي", "Photoréaliste",
                 "photorealistic photography, natural light, sharp details, 50mm lens"),
    "cinema": ("photo", "سينمائي", "Cinématique",
               "cinematic film still, dramatic lighting, shallow depth of field, film grain, anamorphic"),
    "documentaire": ("photo", "وثائقي / صحافة مصورة", "Documentaire / photojournalisme",
                     "documentary photojournalism, candid moments, honest available light, reportage"),
    "portrait": ("photo", "بورتريه", "Portrait photographique",
                 "portrait photography, soft studio light, catchlights, shallow depth of field, expressive face"),
    "paysage": ("photo", "طبيعة ومناظر", "Paysage & nature",
                "landscape nature photography, golden light, deep focus, majestic scenery"),
    "rue": ("photo", "تصوير الشارع", "Photographie de rue",
            "street photography, candid urban life, decisive moment, layered composition"),
    "macro": ("photo", "ماكرو قريب", "Macro",
              "macro photography, extreme close-up, intricate textures, shallow depth of field"),
    "drone": ("photo", "جوي / درون", "Aérien / drone",
              "aerial drone photography, top-down view, geometric patterns from above"),
    "vintage": ("photo", "فيلم قديم 35mm", "Film vintage 35mm",
                "vintage 35mm film photography, warm faded colours, grain, light leaks, nostalgic"),
    "noirblanc": ("photo", "أبيض وأسود", "Noir et blanc",
                  "black and white photography, strong contrast, timeless tones"),
    "noir": ("photo", "نوار غامض", "Film noir",
             "film noir, high contrast chiaroscuro, venetian blind shadows, moody mystery"),
    "golden": ("photo", "الساعة الذهبية", "Golden hour",
               "golden hour photography, warm sunset glow, long shadows, lens flare"),
    "produit": ("photo", "تصوير منتجات", "Photographie produit",
                "product photography, clean studio backdrop, soft reflections, advertising quality"),
    "mode": ("photo", "أزياء ومجلات", "Mode éditoriale",
             "fashion editorial photography, stylish pose, magazine cover lighting"),
    "hdr": ("photo", "HDR عالي التفاصيل", "HDR",
            "HDR photography, vivid detail in highlights and shadows, saturated colours"),
    "longuepose": ("photo", "تعريض طويل", "Pose longue",
                   "long exposure photography, silky motion blur, light trails, serene"),
    "infrarouge": ("photo", "أشعة تحت الحمراء", "Infrarouge",
                   "infrared photography, white foliage, surreal dreamlike colours"),
    "fisheye": ("photo", "عين السمكة", "Fisheye",
                "fisheye lens photography, extreme wide distortion, playful curvature"),
    "tiltshift": ("photo", "مصغّرات تيلت شيفت", "Tilt-shift",
                  "tilt-shift miniature effect, selective blur, toy-like city"),
    "doubleexpo": ("photo", "تعريض مزدوج", "Double exposition",
                   "double exposure photography, two scenes blended poetically in one frame"),
    # ————— Peinture & dessin —————
    "illustration": ("peinture", "رسم توضيحي", "Illustration éditoriale",
                     "editorial illustration, clean shapes, rich colours, magazine art"),
    "aquarelle": ("peinture", "ألوان مائية", "Aquarelle",
                  "watercolour painting, soft washes, paper texture, gentle bleeding edges"),
    "huile": ("peinture", "لوحة زيتية", "Peinture à l'huile",
              "oil painting, visible brushstrokes, rich impasto, canvas texture"),
    "renaissance": ("peinture", "كلاسيكي / عصر النهضة", "Classique Renaissance",
                    "classical renaissance painting, chiaroscuro, balanced composition, old masters"),
    "baroque": ("peinture", "باروك", "Baroque",
                "baroque painting, dramatic light, rich ornament, dynamic movement"),
    "impressionnisme": ("peinture", "انطباعي", "Impressionnisme",
                        "impressionist painting, broken colour, visible dabs of paint, shimmering light"),
    "vangogh": ("peinture", "ما بعد الانطباعية", "Post-impressionnisme tourbillonnant",
                "post-impressionist swirling brushstrokes, expressive colour, starry energy"),
    "cubisme": ("peinture", "تكعيبي", "Cubisme",
                "cubist painting, fragmented geometric planes, multiple viewpoints"),
    "surrealisme": ("peinture", "سريالي", "Surréalisme",
                    "surrealist painting, dreamlike melting forms, impossible landscapes, symbolic"),
    "abstrait": ("peinture", "تجريدي", "Abstrait",
                 "abstract art, bold shapes and colour fields, expressive composition"),
    "minimaliste": ("peinture", "بسيط / مينيمال", "Minimalisme",
                    "minimalist art, lots of negative space, few elements, calm precision"),
    "popart": ("peinture", "بوب آرت", "Pop art",
               "pop art, bold flat colours, halftone dots, comic energy"),
    "artnouveau": ("peinture", "آرت نوفو", "Art nouveau",
                   "art nouveau, flowing organic lines, ornamental floral frames, elegant curves"),
    "artdeco": ("peinture", "آرت ديكو", "Art déco",
                "art deco, geometric gold and black, symmetrical luxury, 1920s elegance"),
    "ukiyoe": ("peinture", "يوكييو ياباني", "Ukiyo-e japonais",
               "ukiyo-e Japanese woodblock print, flat colour areas, bold outlines, waves and nature"),
    "encrechinoise": ("peinture", "حبر صيني", "Encre chinoise",
                      "Chinese ink painting, brush strokes, misty mountains, lots of white space"),
    "geometrieislamique": ("peinture", "زخرفة إسلامية هندسية", "Géométrie islamique",
                           "Islamic geometric art, intricate interlacing patterns, arabesque, gold and turquoise"),
    "traditionnel": ("peinture", "تراثي جزائري / مغاربي", "Patrimoine algérien / maghrébin",
                     "Algerian editorial illustration, white and green geometry, red accents, kasbah textures, warm Mediterranean light"),
    "mosaique": ("peinture", "فسيفساء", "Mosaïque",
                 "mosaic artwork, small coloured tiles forming the image, Byzantine richness"),
    "vitrail": ("peinture", "زجاج ملون", "Vitrail",
                "stained glass artwork, jewel colours, lead lines, glowing light"),
    "graffiti": ("peinture", "غرافيتي / فن الشارع", "Graffiti / street art",
                 "graffiti street art, spray paint, bold tags and mural colours on a wall"),
    "tatouage": ("peinture", "فن الوشم", "Art du tatouage",
                 "tattoo art style, bold linework, traditional flash sheet, limited palette"),
    "psychedelique": ("peinture", "سايكدليك", "Psychédélique",
                      "psychedelic art, swirling saturated colours, optical patterns, 1960s poster"),
    "affichepropagande": ("peinture", "ملصق دعائي", "Affiche de propagande",
                          "vintage propaganda poster style, bold flat shapes, limited colours, strong message"),
    "affiche_retro": ("peinture", "ملصق ريترو", "Affiche rétro",
                      "retro travel poster, flat colours, vintage typography mood, screen print"),
    "epique": ("peinture", "لوحة ملحمية / حربية", "Peinture épique",
               "epic historical battle painting, grand scale, dramatic sky, heroic composition"),
    "livreenfant": ("peinture", "كتاب أطفال", "Livre pour enfants",
                    "children's book illustration, soft friendly shapes, warm storybook colours"),
    "conte": ("peinture", "حكاية مصورة", "Conte illustré",
              "storybook illustration, whimsical detail, gentle magic, hand-painted feel"),
    # ————— Animation & cartoon —————
    "anime": ("animation", "أنمي", "Anime",
              "anime style, vibrant colours, clean line art, expressive characters"),
    "manga": ("animation", "مانغا أبيض وأسود", "Manga",
              "manga style, black and white ink, screentones, dynamic panels"),
    "ghibli": ("animation", "أنيميشن ياباني حالم", "Animation japonaise onirique",
               "hand-painted Japanese animation style, lush nature, soft sky, nostalgic warmth"),
    "pixar3d": ("animation", "ثلاثي الأبعاد كرتوني", "Animation 3D",
                "3D animated film render, soft studio lighting, smooth materials, expressive characters"),
    "disney2d": ("animation", "كرتون كلاسيكي مرسوم", "Animation 2D classique",
                 "classic hand-drawn 2D animation, rounded shapes, painted backgrounds, musical warmth"),
    "cartoon": ("animation", "كرتون مرح", "Cartoon",
                "cartoon style, exaggerated expressions, bold outlines, bright flat colours"),
    "comics": ("animation", "قصص مصورة أمريكية", "Comic book",
               "American comic book art, inked outlines, halftone shading, dynamic action"),
    "romangraphique": ("animation", "رواية مصورة", "Roman graphique",
                       "graphic novel art, muted palette, cinematic panels, literary mood"),
    "pixelart": ("animation", "بكسل آرت", "Pixel art",
                 "pixel art, retro game sprites, limited palette, crisp pixels"),
    "voxel": ("animation", "فوكسل مكعبات", "Voxel art",
              "voxel art, chunky 3D cubes, isometric game diorama"),
    "claymation": ("animation", "صلصال / ستوب موشن", "Claymation / stop motion",
                   "claymation stop motion, handmade clay figures, fingerprints in clay, miniature set"),
    "papier": ("animation", "قصاصات ورق / كولاج", "Papier découpé / collage",
               "paper cutout collage art, layered coloured paper, visible scissor edges"),
    "origami": ("animation", "أوريغامي ورقي", "Origami",
                "origami paper art, folded geometric forms, soft shadows, minimal backdrop"),
    "miniature": ("animation", "مجسم مصغر / ديوراما", "Miniature / diorama",
                  "miniature diorama, tiny handcrafted scene, tilt-shift depth, model details"),
    # ————— Imaginaire —————
    "cyberpunk": ("imaginaire", "سايبربانك نيون", "Cyberpunk néon",
                  "cyberpunk, neon signs, rainy futuristic city, high-tech low-life"),
    "scifi": ("imaginaire", "خيال علمي", "Science-fiction",
              "sci-fi concept art, futuristic technology, epic scale, atmospheric haze"),
    "fantasy": ("imaginaire", "فانتازيا", "Fantasy",
                "fantasy art, magical creatures, enchanted landscapes, painterly light"),
    "darkfantasy": ("imaginaire", "فانتازيا مظلمة", "Dark fantasy",
                    "dark fantasy, gothic castles, ominous mist, dramatic chiaroscuro"),
    "steampunk": ("imaginaire", "ستيمبانك بخاري", "Steampunk",
                  "steampunk, brass gears, steam machines, Victorian clothing and goggles"),
    "dieselpunk": ("imaginaire", "ديزلبانك", "Dieselpunk",
                   "dieselpunk, 1940s machinery, riveted metal, retro-futuristic war machines"),
    "vaporwave": ("imaginaire", "فابورويف", "Vaporwave",
                  "vaporwave aesthetic, pastel pink and teal, Greek statues, retro computer grids"),
    "synthwave": ("imaginaire", "سينثويف", "Synthwave",
                  "synthwave, neon sunset grid, chrome typography mood, 1980s retro future"),
    "horreur": ("imaginaire", "رعب / قوطي", "Horreur gothique",
                "gothic horror, haunted architecture, fog, eerie moonlight, unsettling mood"),
    "glitch": ("imaginaire", "غليتش رقمي", "Glitch art",
               "glitch art, digital distortion, RGB split, datamoshing artefacts"),
    # ————— Design —————
    "plat": ("design", "توضيح مسطح", "Illustration plate",
             "flat illustration, simple shapes, no gradients, modern editorial"),
    "vectoriel": ("design", "فيكتور", "Illustration vectorielle",
                  "vector illustration, clean scalable shapes, smooth curves, flat colours"),
    "isometrique": ("design", "إيزومتري ثلاثي الأبعاد", "Isométrique 3D",
                    "isometric 3D illustration, tiny detailed scene, soft shadows, pastel palette"),
    "lowpoly": ("design", "لو بولي مضلعات", "Low poly",
                "low poly 3D art, faceted triangles, flat shading, stylised landscape"),
    "architecture": ("design", "تصور معماري", "Visualisation architecturale",
                     "architectural visualization render, photoreal building, people for scale, blue sky"),
    "interieur": ("design", "تصميم داخلي", "Design d'intérieur",
                  "interior design render, warm materials, natural window light, styled furniture"),
    "infographie": ("design", "إنفوغرافيك", "Infographie",
                    "infographic style, clean icons, charts and diagrams, clear hierarchy"),
}

# Anciennes clés (première version du sélecteur) -> clés actuelles
ALIASES = {"troisd": "pixar3d"}

STYLE_DEFAUT = "illustration"


def normaliser(style: str) -> str:
    style = ALIASES.get(style or "", style or "")
    return style if style in STYLES else STYLE_DEFAUT


def directive(style: str) -> str:
    return STYLES[normaliser(style)][3]


# Styles dont le look EST l'ancien rendu par défaut : pas d'interdiction.
_STYLES_LOOK_HISTORIQUE = {"illustration", "traditionnel"}


def prompt_image(style: str, sujet: str, theme: str = "") -> str:
    """Prompt d'image où le style choisi GOUVERNE, en tête et répété.

    Avant : le prompt commençait par « Editorial illustration… warm
    light » et le style n'arrivait qu'en suffixe faible — tous les
    styles ressortaient en illustration éditoriale chaude, le look
    historique. Ici le style est l'instruction première, le sujet
    vient après, et l'ancien look est explicitement interdit quand
    ce n'est pas le style choisi.
    """
    cle = normaliser(style)
    d = STYLES[cle][3]
    interdit = ""
    if cle not in _STYLES_LOOK_HISTORIQUE:
        interdit = (" STRICTLY FORBIDDEN: editorial magazine illustration, "
                    "generic warm illustration look, flat vector clip-art — "
                    "the chosen style above must be unmistakable.")
    theme_txt = f" Visual theme: {theme[:100]}." if theme else ""
    return (
        f"MANDATORY IMAGE STYLE — the ENTIRE image must be rendered as: {d}. "
        f"Every element, character, background, light and colour follows "
        f"this style and no other. "
        f"Subject: {sujet[:180]}.{theme_txt} "
        f"Elegant composition, respectful fully-clothed people if any, "
        f"no text, no watermark.{interdit} "
        f"Reminder, style above all: {d}."
    )


def catalogue() -> list[dict]:
    """Pour le sélecteur de l'interface : groupes + styles cherchables."""
    return [
        {"cle": cle, "groupe": groupe,
         "groupe_ar": GROUPES[groupe][0], "groupe_fr": GROUPES[groupe][1],
         "ar": ar, "fr": fr}
        for cle, (groupe, ar, fr, _directive) in STYLES.items()
    ]
