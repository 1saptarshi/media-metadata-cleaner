# CleanMeta — Media & Text Metadata Cleaner

A browser-based HTML, CSS and JavaScript utility for re-encoding images and videos and removing hidden Unicode formatting characters from text.

## Run locally
1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. Choose Images, Videos or Text.
4. Process the selected media or paste text and clean it.
5. Download the generated output.

No backend or build tools are required. Files and text are processed locally in your browser.

## Features
- Images: JPG/JPEG, PNG, WebP and BMP are re-encoded through Canvas.
- Videos: supported video inputs are re-recorded as WebM using MediaRecorder.
- Text: removes selected invisible Unicode characters, bidi controls, BOM, non-printing control characters and trailing line whitespace; supports up to 10,000 words.
- Download: output is provided as a new file; originals are not modified.

## Important limitations
- Video output is WebM, not the original MP4/MOV container. Browser codec support varies; current Chrome or Edge is recommended. Keep the tab active while processing.
- Video re-encoding may change quality or frame rate and may not preserve audio in every browser. Review the output before deleting the original.
- Image re-encoding may change compression and color characteristics. Animated GIF is not supported.
- Plain-text files do not have a standard EXIF-style metadata format for author, GPS or camera data. The Text tool cleans invisible characters and formatting controls, not document properties in Word/PDF files.
- Re-encoding does not guarantee removal of every possible application-specific metadata field. Verify sensitive files with a dedicated metadata inspection tool when needed.

## Project files
- `index.html` — interface
- `style.css` — responsive styling
- `script.js` — image, video and text cleaning logic
