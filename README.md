# CleanMeta — Media Metadata Remover

A client-side HTML, CSS and JavaScript project that re-encodes images and videos to avoid carrying their original embedded metadata into the output.

## Run locally
1. Extract the ZIP file.
2. Open `index.html` in a modern browser.
3. Choose **Images** or **Videos**, select a file, then click **Remove metadata**.
4. Download the cleaned output.

No backend or build tools are required. Files are processed in the browser and are not uploaded.

## Supported processing
- Images: JPG/JPEG, PNG, WebP and BMP. The image is drawn to a canvas and exported again. EXIF, GPS and camera metadata are not copied to the new file.
- Videos: browser-supported video input is played, its frames are captured and re-encoded using `MediaRecorder` into WebM. Audio is included when the browser allows audio-track capture.

## Important limitations
- Video support depends on browser codecs and source format. Output is WebM, not the original MP4/MOV container.
- Video re-encoding may reduce quality, change frame rate, omit subtitles/chapters/attachments, or fail to preserve audio on some browsers. Review the result before deleting the original.
- Image re-encoding may change compression and color characteristics. Animated GIFs are not supported; canvas export would not preserve the animation.
- This tool removes metadata from the newly generated output; it does not modify the original file.
- For highly sensitive material, use a dedicated metadata inspection tool to verify the output before publishing.

## Project files
- `index.html` — app structure
- `style.css` — responsive interface
- `script.js` — file handling, image re-encoding and video recording


## Text metadata cleaning (10,000 words)
The Text tab accepts pasted text or UTF-8 `.txt`, `.html`, and `.htm` files, with a maximum of 10,000 whitespace-separated words per session. It can:
- Strip HTML document metadata and non-content elements (such as `head`, `meta`, `title`, scripts and styles) and extract readable body text.
- Remove invisible Unicode formatting/control characters, including common zero-width and bidirectional control characters.
- Normalize line endings and excess whitespace.
- Copy the result or download it as `cleaned-text.txt`.

This is a privacy/cleanup utility, not a forensic metadata sanitizer for every document format. It does not parse DOCX/PDF metadata, and removing hidden characters or HTML markup may affect text that intentionally uses those characters or formatting. Always review the cleaned result.
