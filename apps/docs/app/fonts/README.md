# Documentation fonts

The docs app serves these files itself, so builds and visitors never contact a font service. [`layout.tsx`](../layout.tsx) loads them.

| File | Made from | Covers | License |
| --- | --- | --- | --- |
| `bricolage-grotesque.woff2` | [Bricolage Grotesque](https://github.com/ateliertriay/bricolage/tree/84745e5b96261ae5f8c6c856e262fe78d1d6efdd) at `84745e5` | Weights 200 to 800, optical sizes 12 to 96 | [OFL 1.1](bricolage-grotesque-OFL.txt) |
| `easecraft-docs-sans.woff2` | [Source Sans 3](https://github.com/adobe-fonts/source-sans/tree/ed1808970eb3c7301c9a523bee26473ba0bb62fa) 3.052R | Weights 200 to 900 | [OFL 1.1](source-sans-OFL.txt), "Source" is a reserved name |
| `easecraft-docs-mono-400.woff2`<br>`easecraft-docs-mono-500.woff2` | [IBM Plex Mono](https://github.com/IBM/plex/tree/1da12f02587b630c07e92692d21492d722f53614/packages/plex-mono) 1.1.0 | Weights 400 and 500 | [OFL 1.1](ibm-plex-OFL.txt), "Plex" is a reserved name |

## License

These files are under the SIL Open Font License 1.1, not the repository's MIT license. It allows changing and redistributing them, as long as the license stays with them and a changed version does not use a reserved name. Removing unused characters counts as a change, which is why the Adobe and IBM fonts have new names here. Keep the `-OFL.txt` files next to the fonts.

## Changing a font

[`build.py`](build.py) downloads the pinned originals and rebuilds all four files. Only that script needs network access. Running it unchanged gives identical files, so the binaries can be checked against the recipe.

- **Characters:** the files cover Western European text, punctuation and currency symbols. Anything else, such as `✓`, uses the visitor's system font. Extend `CHARACTERS` if the docs need more.
- **Weights:** each mono weight is its own file. The docs turn off `font-synthesis`, so mono text styled 600 or 700 shows the 500 file.
- **Metrics:** if a font's line height or letter widths change, update [`fallbacks.css`](fallbacks.css) too, or the page moves when the fonts arrive.
