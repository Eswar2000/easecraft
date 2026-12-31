"""Rebuild the documentation's web fonts from their publishers' releases.

The app only uses the committed .woff2 files. Run this to change a font or its characters:

    pip install fonttools==4.69.1 brotli==1.2.1
    python build.py
"""

from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools.subset import Options, Subsetter, parse_unicodes
from fontTools.ttLib import TTFont, newTable
from fontTools.varLib.instancer import instantiateVariableFont

# The "latin" range Google Fonts serves, plus every currency symbol (20A0-20C0), because visitors
# can type one into the Number Ticker demo.
CHARACTERS = (
    "0-FF,131,152-153,2BB-2BC,2C6,2DA,2DC,304,308,329,"
    "2000-206F,20A0-20C0,2122,2191,2193,2212,2215,FEFF,FFFD"
)

BRICOLAGE = "ateliertriay/bricolage/84745e5b96261ae5f8c6c856e262fe78d1d6efdd"
SOURCE_SANS = "adobe-fonts/source-sans/ed1808970eb3c7301c9a523bee26473ba0bb62fa"  # 3.052R
# Later Plex Mono releases redraw some letters, so this stays on 1.1.0.
PLEX = "IBM/plex/1da12f02587b630c07e92692d21492d722f53614/packages/plex-mono"

# Output, source, (ascent, descent), and a new name where the license reserves the original.
FONTS = [
    (
        "bricolage-grotesque",
        f"{BRICOLAGE}/fonts/variable/BricolageGrotesque%5Bopsz,wdth,wght%5D.ttf",
        (930, -270),
        None,
    ),
    (
        "easecraft-docs-sans",
        f"{SOURCE_SANS}/VF/SourceSans3VF-Upright.ttf",
        (1024, -400),
        ("Easecraft Docs Sans", "Regular", "Source Sans 3 by Adobe"),
    ),
    (
        "easecraft-docs-mono-400",
        f"{PLEX}/fonts/complete/ttf/IBMPlexMono-Regular.ttf",
        (1025, -275),
        ("Easecraft Docs Mono", "Regular", "IBM Plex Mono by IBM"),
    ),
    (
        "easecraft-docs-mono-500",
        f"{PLEX}/fonts/complete/ttf/IBMPlexMono-Medium.ttf",
        (1025, -275),
        ("Easecraft Docs Mono", "Medium", "IBM Plex Mono by IBM"),
    ),
]


def rename(font, family, style, original):
    """Replace every name a user can see. Copyright, trademark and license records stay."""
    names, postscript = font["name"], f"{family}-{style}".replace(" ", "")
    if "fvar" in font:
        for instance in font["fvar"].instances:
            instance.postscriptNameID = 0xFFFF
    for name_id in (16, 17, 25):
        names.removeNames(nameID=name_id)
    for name_id, text in {
        1: f"{family} {style}",
        3: f"{postscript};{names.getDebugName(5)}",
        4: f"{family} {style}",
        6: postscript,
        10: f"Subset of {original}, renamed as its license requires.",
    }.items():
        names.setName(text, name_id, 3, 1, 0x409)


def build(output, source, metrics, new_name):
    with urlopen(f"https://raw.githubusercontent.com/{source}") as response:
        font = TTFont(BytesIO(response.read()), recalcTimestamp=False)
    if new_name:
        rename(font, *new_name)

    options = Options(hinting=False, name_IDs=["*"], drop_tables=["DSIG", "meta"])
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=parse_unicodes(CHARACTERS))
    subsetter.subset(font)
    if "fvar" in font and any(axis.axisTag == "wdth" for axis in font["fvar"].axes):
        font = instantiateVariableFont(font, {"wdth": 100})

    # Same line box on every platform, and smooth unhinted outlines on Windows.
    hhea, os2 = font["hhea"], font["OS/2"]
    hhea.ascent, hhea.descent, hhea.lineGap = (*metrics, 0)
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = (*metrics, 0)
    os2.version, os2.fsSelection = max(os2.version, 4), os2.fsSelection | 1 << 7
    if "gasp" not in font:
        font["gasp"] = gasp = newTable("gasp")
        gasp.version, gasp.gaspRange = 1, {0xFFFF: 0b1111}

    font.flavor = "woff2"
    path = Path(__file__).with_name(f"{output}.woff2")
    font.save(path)
    print(f"{path.name}: {path.stat().st_size:,} bytes")


if __name__ == "__main__":
    for font in FONTS:
        build(*font)
