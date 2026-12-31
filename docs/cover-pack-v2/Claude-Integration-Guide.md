# AC CNY 2027 — Dress Your Story Cover Pack V2

## Update
Replace V1 with V2's individual overlays and cover-config.json. The ten IDs, display names, order, and relative overlay filenames are unchanged. Keep the original pack as backup. Do not change any unrelated campaign logic.

## Canvas and layers
- Exact 1080 × 1920 (9:16) portrait canvas. Each PNG is RGBA, with transparent photo, text and logo areas. Render the overlay at (0,0) across the full canvas on top of the customer's selected photo.
- Allow photo zoom and positioning independently of overlays. Do not stretch customer photos. The two preview sheets use AI-generated sample photos only to compare dark and light backgrounds; they are not overlay assets or customer photos.
- Use the existing official AC logo asset separately, black or white only, with original proportions. No logos or type are baked into the overlays.
- Keep the editable wish (1–2 lines, up to 24 user-visible characters) and fixed text DRESS YOUR STORY · 穿出你的故事 on separate layers. Use Unicode grapheme counting where supported. Shrink font size to fit the text boxes; do not extend beyond their bounds. The fixed text is not editable.
- Switching covers preserves photo, crop, and wish. Export the photo, overlay, logo and both text layers to a single 1080 × 1920 image matching the editor preview. Do not export controls.

## Exact safe zones (normalized top-left x, y, width, height)
- Logo: 0.39, 0.03, 0.22, 0.08.
- Text: 0.15, 0.72, 0.70, 0.12.
- Central photo test region: 0.15, 0.18, 0.70, 0.54.
All ten designs use these zones. Each entry contains the zone rectangles, recommended centred placement, and text subzones for the wish and fixed line. Fit the entire text/logo bounding boxes including ascenders/descenders inside the safe zones, and select high-contrast black or white. Minimal local text shadow is permitted only if necessary for readability. Avoid large opaque blocks.

## Asset quality and QA
The original low-resolution sheet served as inspiration only. Each design's decoration was generated in an individual high-resolution transparent asset, arranged on a native 1080 × 1920 canvas with newly rendered thin borders, and downscaled rather than enlarging a small cover thumbnail. No checkerboard or background was removed. Tiny low-alpha residue was suppressed and adjoining ornament ends tapered where needed. Designs retain their approved themes but have minor motif and layout differences from V1. The V2 comparison previews were approved before the archive was saved.

All 10 PNGs are verified RGBA 1080 × 1920, all three safe-zone rectangles were checked pixel by pixel and maximum alpha is zero, and alpha-weighted artwork coverage is below 15%. This is an alpha-weighted metric, not a count of every pixel containing any ornament. The dark/light previews look cleaner than V1; coloured antialiased edges remain naturally semi-transparent and minor AI-generated edge details may still be visible at full resolution. Verify visually on additional dark/light customer photos and test full resolution exports with long Chinese and English wishes before launch.

Do not recreate or simplify the artwork with CSS or emojis. Do not add new backgrounds or circles. Do not change campaign mechanics, rewards, submission flow, or deployment settings; review in the prototype first.
