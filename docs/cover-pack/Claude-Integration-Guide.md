# AC CNY 2027 — Magazine cover integration guide

## Assets
Use the ten individual RGBA PNGs under overlays/ and the matching cover-config.json. Each is 1080 × 1920 (9:16); order is five goat designs followed by five CNY designs. Preview sheet shows them on a neutral gray test background, not an embedded background.

## Implement in the AC prototype
1. Render a 9:16 canvas; draw the customer photo full bleed with cover crop, pan and zoom. Do not circular-crop it.
2. Draw the chosen supplied transparent PNG at (0,0), full canvas dimensions. Do not redraw the ornament in CSS, SVG or emoji. The thumbnail should use the actual supplied overlay.
3. Place the official brand logo from AC's existing original black/white SVG or transparent PNG as a separate layer. Keep its proportions and select black or white for photo contrast. Do not generate or approximate the logo. The actual logo files are not embedded in this pack.
4. Render the editable customer tagline independently, then the fixed campaign text: DRESS YOUR STORY · 穿出你的故事. Keep the latter unchanged; never bake either text layer into the overlay. The normalized positions in cover-config.json are suggested starting points; preview against customer photos, fit text dynamically, and move modestly to avoid faces and decorations. Keep these elements in the lower portion. Choose text contrast per photo; a minimal local shadow or small translucent backing is acceptable for legibility, not a broad opaque panel.
5. Switching templates must retain the customer's photo, crop and tagline. Provide repositioning controls. Export only the four visual layers (photo, overlay, official logo, dynamic text consisting of tagline and fixed campaign label) in one 1080 × 1920 image matching the preview. Exclude editor UI.
6. Keep the existing campaign rules, submission flow, voting and other features unchanged.

## Asset extraction and quality
The approved source was a 1536 × 1024 contact sheet containing ten frames, not individual production-resolution illustrations. It contained a baked grayscale checkerboard with no actual alpha channel. Each frame was cropped in the approved order; neutral checkerboard pixels were separated from the warm-colored artwork using a chroma-derived alpha mask with light morphological cleanup, then the crop was resized to exact 9:16. This is a technical conversion, not a regeneration. A small aspect-ratio normalization was made and original details are upscaled from roughly 280 × 470 pixels per frame. Fine lines may look softer or show residual pale edge artifacts on very dark photos; pale highlights can be partially transparent. No new design was invented. Native high-resolution transparent originals would be needed for perfect production-quality edges. The original amount of ornament coverage was preserved rather than forcibly removing artwork to meet a 15% target.

All overlays have verified alpha channels, 1080 × 1920 dimensions and a fully transparent central 100 × 100 sample. Per-frame approximate alpha-weighted artwork coverage and percentage of fully transparent pixels are recorded in the configuration. The preview sheet uses a flat gray background so transparency and edges are easy to review. Test all four customer photo categories and both dark/light photos before production release.
