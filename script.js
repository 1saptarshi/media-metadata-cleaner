const fileInput = document.getElementById('fileInput');
const dropzone = document.getElementById('dropzone');
const browseBtn = document.getElementById('browseBtn');
const imageTab = document.getElementById('imageTab');
const videoTab = document.getElementById('videoTab');
const filePanel = document.getElementById('filePanel');
const previewWrap = document.getElementById('previewWrap');
const fileDetails = document.getElementById('fileDetails');
const cleanBtn = document.getElementById('cleanBtn');
const downloadBtn = document.getElementById('downloadBtn');
const statusEl = document.getElementById('status');
const progress = document.getElementById('progress');
const progressBar = document.getElementById('progressBar');

let mode = 'image';
let selectedFile = null;
let outputUrl = null;

function setMode(nextMode) {
  mode = nextMode;
  imageTab.classList.toggle('active', mode === 'image');
  videoTab.classList.toggle('active', mode === 'video');
  imageTab.setAttribute('aria-selected', String(mode === 'image'));
  videoTab.setAttribute('aria-selected', String(mode === 'video'));
  document.getElementById('dropTitle').textContent = mode === 'image' ? 'Drop images here' : 'Drop a video here';
  document.getElementById('dropSubtitle').textContent = 'or click to browse your device';
  document.getElementById('formatHint').textContent = mode === 'image'
    ? 'JPG, JPEG, PNG, WebP, BMP'
    : 'MP4, WebM, MOV (browser codec support varies)';
  fileInput.accept = mode === 'image' ? 'image/jpeg,image/png,image/webp,image/bmp' : 'video/*';
  fileInput.multiple = false;
  resetSelection();
}
imageTab.addEventListener('click', () => setMode('image'));
videoTab.addEventListener('click', () => setMode('video'));
browseBtn.addEventListener('click', e => { e.stopPropagation(); fileInput.click(); });
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadFile(fileInput.files[0]); });
['dragenter','dragover'].forEach(type => dropzone.addEventListener(type, e => { e.preventDefault(); dropzone.classList.add('dragover'); }));
['dragleave','drop'].forEach(type => dropzone.addEventListener(type, e => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
dropzone.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
document.getElementById('removeFileBtn').addEventListener('click', resetSelection);
cleanBtn.addEventListener('click', processFile);

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function clearOutput() {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  outputUrl = null;
  downloadBtn.removeAttribute('href');
  downloadBtn.classList.add('disabled');
}
function resetSelection() {
  selectedFile = null;
  clearOutput();
  fileInput.value = '';
  filePanel.classList.add('hidden');
  dropzone.classList.remove('hidden');
  previewWrap.innerHTML = '';
  statusEl.textContent = '';
  progress.classList.add('hidden');
  progressBar.style.width = '0%';
}
function loadFile(file) {
  const isCorrectType = mode === 'image' ? file.type.startsWith('image/') : file.type.startsWith('video/');
  if (!isCorrectType) {
    alert(`Please select a valid ${mode} file.`);
    return;
  }
  if (mode === 'image' && !['image/jpeg','image/png','image/webp','image/bmp'].includes(file.type)) {
    alert('Supported image formats: JPG, PNG, WebP and BMP.');
    return;
  }
  selectedFile = file;
  clearOutput();
  filePanel.classList.remove('hidden');
  dropzone.classList.add('hidden');
  fileDetails.textContent = `${file.name} · ${formatBytes(file.size)} · ${file.type || 'unknown format'}`;
  previewWrap.innerHTML = '';
  const url = URL.createObjectURL(file);
  if (mode === 'image') {
    const img = document.createElement('img');
    img.alt = 'Selected image preview';
    img.src = url;
    previewWrap.appendChild(img);
  } else {
    const video = document.createElement('video');
    video.src = url; video.controls = true; video.preload = 'metadata';
    previewWrap.appendChild(video);
  }
  statusEl.textContent = mode === 'image'
    ? 'Ready. The image will be re-encoded to remove embedded metadata.'
    : 'Ready. Video will be re-recorded as WebM; this may take the length of the video.';
  cleanBtn.disabled = false;
  cleanBtn.textContent = 'Remove metadata';
}
function showProgress(value) {
  progress.classList.remove('hidden');
  progressBar.style.width = `${value}%`;
}
function makeDownload(blob, filename, message) {
  clearOutput();
  outputUrl = URL.createObjectURL(blob);
  downloadBtn.href = outputUrl;
  downloadBtn.download = filename;
  downloadBtn.classList.remove('disabled');
  statusEl.textContent = message;
  showProgress(100);
  cleanBtn.disabled = false;
  cleanBtn.textContent = 'Process again';
}
async function processImage(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { alpha: true });
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const mime = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error('Image encoding failed.')), mime, 0.94);
  });
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const base = file.name.replace(/\.[^.]+$/, '');
  makeDownload(blob, `${base}-clean.${ext}`, `Done. Download the cleaned image (${formatBytes(blob.size)}). Image metadata such as EXIF, GPS and camera details is not copied into the re-encoded file.`);
}
async function processVideo(file) {
  if (!('MediaRecorder' in window)) throw new Error('This browser does not support MediaRecorder. Try a recent version of Chrome, Edge or Firefox.');
  const video = document.createElement('video');
  video.muted = false;
  video.playsInline = true;
  video.preload = 'auto';
  const sourceUrl = URL.createObjectURL(file);
  video.src = sourceUrl;
  await new Promise((resolve, reject) => {
    video.onloadedmetadata = resolve;
    video.onerror = () => reject(new Error('Could not read this video. Try MP4 or WebM.'));
  });
  if (!video.videoWidth || !video.videoHeight) throw new Error('Video dimensions could not be detected.');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  const canvasStream = canvas.captureStream(30);
  let audioTracks = [];
  try {
    const sourceStream = video.captureStream ? video.captureStream() : video.mozCaptureStream?.();
    if (sourceStream) audioTracks = sourceStream.getAudioTracks();
  } catch (_) { /* Audio capture may be unavailable for some formats/browsers. */ }
  const outputStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
  const mimeCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType = mimeCandidates.find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) throw new Error('No supported WebM recording codec was found in this browser.');
  const recorder = new MediaRecorder(outputStream, { mimeType });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise(resolve => recorder.onstop = resolve);
  recorder.start(1000);
  video.currentTime = 0;
  await video.play();
  const duration = Number.isFinite(video.duration) ? video.duration : 0;
  await new Promise((resolve, reject) => {
    let raf;
    const draw = () => {
      if (video.ended || video.paused) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (duration) showProgress(Math.min(95, Math.round((video.currentTime / duration) * 95)));
      raf = requestAnimationFrame(draw);
    };
    video.addEventListener('ended', () => { cancelAnimationFrame(raf); resolve(); }, { once: true });
    video.addEventListener('error', () => { cancelAnimationFrame(raf); reject(new Error('Video playback failed during processing.')); }, { once: true });
    draw();
  });
  recorder.stop();
  await stopped;
  outputStream.getTracks().forEach(track => track.stop());
  video.pause();
  video.removeAttribute('src');
  video.load();
  URL.revokeObjectURL(sourceUrl);
  const blob = new Blob(chunks, { type: 'video/webm' });
  if (!blob.size) throw new Error('The cleaned video is empty. Try another browser or source file.');
  const base = file.name.replace(/\.[^.]+$/, '');
  makeDownload(blob, `${base}-clean.webm`, `Done. Download the cleaned WebM video (${formatBytes(blob.size)}). Video was re-encoded; check playback and audio before sharing.`);
}
async function processFile() {
  if (!selectedFile) return;
  cleanBtn.disabled = true;
  cleanBtn.textContent = 'Processing…';
  statusEl.textContent = 'Processing locally in your browser…';
  showProgress(5);
  try {
    if (mode === 'image') await processImage(selectedFile);
    else await processVideo(selectedFile);
  } catch (error) {
    statusEl.textContent = `Could not process file: ${error.message}`;
    cleanBtn.disabled = false;
    cleanBtn.textContent = 'Try again';
  }
}


// Text metadata cleaner — 10,000-word session limit.
const textTab = document.getElementById('textTab');
const textPanel = document.getElementById('textPanel');
const textInput = document.getElementById('textInput');
const textFileInput = document.getElementById('textFileInput');
const wordCountEl = document.getElementById('wordCount');
const charCountEl = document.getElementById('charCount');
const textStatus = document.getElementById('textStatus');
const textOutput = document.getElementById('textOutput');
const textOutputWrap = document.getElementById('textOutputWrap');
const outputWordCount = document.getElementById('outputWordCount');
const MAX_WORDS = 10000;

function countWords(value) {
  const trimmed = value.trim();
  return trimmed ? (trimmed.match(/\S+/g) || []).length : 0;
}
function updateTextCounts() {
  const words = countWords(textInput.value);
  wordCountEl.textContent = `${words.toLocaleString()} / ${MAX_WORDS.toLocaleString()} words`;
  wordCountEl.classList.toggle('limit-reached', words > MAX_WORDS);
  charCountEl.textContent = `${textInput.value.length.toLocaleString()} characters`;
  document.getElementById('cleanTextBtn').disabled = words > MAX_WORDS || words === 0;
}
function activateTextMode() {
  mode = 'text';
  [imageTab, videoTab, textTab].forEach(tab => {
    const active = tab === textTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  dropzone.classList.add('hidden');
  filePanel.classList.add('hidden');
  textPanel.classList.remove('hidden');
}
textTab.addEventListener('click', activateTextMode);
imageTab.addEventListener('click', () => {
  textPanel.classList.add('hidden');
  setMode('image');
});
videoTab.addEventListener('click', () => {
  textPanel.classList.add('hidden');
  setMode('video');
});
textInput.addEventListener('input', () => {
  updateTextCounts();
  textOutputWrap.classList.add('hidden');
  textStatus.textContent = 'Ready to clean. Your text stays in this browser.';
});
textFileInput.addEventListener('change', async () => {
  const file = textFileInput.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) {
    textStatus.textContent = 'File is too large. Please choose a text file smaller than 2 MB.';
    textFileInput.value = '';
    return;
  }
  try {
    textInput.value = await file.text();
    updateTextCounts();
    textOutputWrap.classList.add('hidden');
    textStatus.textContent = `Loaded ${file.name}. Check the word count before cleaning.`;
    activateTextMode();
  } catch (err) {
    textStatus.textContent = 'Could not read this file. Please try a UTF-8 TXT or HTML file.';
  }
});
document.getElementById('cleanTextBtn').addEventListener('click', () => {
  const source = textInput.value;
  const words = countWords(source);
  if (!words) {
    textStatus.textContent = 'Enter or upload some text first.';
    return;
  }
  if (words > MAX_WORDS) {
    textStatus.textContent = `The limit is ${MAX_WORDS.toLocaleString()} words. Reduce the text and try again.`;
    return;
  }
  const result = cleanTextMetadata(source);
  textOutput.value = result;
  outputWordCount.textContent = `${countWords(result).toLocaleString()} words`;
  textOutputWrap.classList.remove('hidden');
  textStatus.textContent = 'Cleaning complete. Review the result before using it; some invisible formatting and HTML markup may have been intentionally removed.';
});
document.getElementById('clearTextBtn').addEventListener('click', () => {
  textInput.value = '';
  textOutput.value = '';
  textOutputWrap.classList.add('hidden');
  textFileInput.value = '';
  updateTextCounts();
  textStatus.textContent = 'Text cleared.';
});
document.getElementById('copyTextBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(textOutput.value);
    textStatus.textContent = 'Cleaned text copied to clipboard.';
  } catch (_) {
    textOutput.focus();
    textOutput.select();
    textStatus.textContent = 'Select the text and copy it manually; clipboard access was blocked by the browser.';
  }
});
document.getElementById('downloadTextBtn').addEventListener('click', () => {
  const blob = new Blob([textOutput.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cleaned-text.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  textStatus.textContent = 'Cleaned text download started.';
});

function cleanTextMetadata(input) {
  let text = input.replace(/^\uFEFF/, '');

  // If HTML is provided, remove metadata-bearing elements and hidden markup,
  // then extract readable text rather than preserving executable markup.
  if (/<\s*(?:html|head|body|meta|title|script|style)\b/i.test(text)) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    doc.querySelectorAll('head, meta, title, script, style, link, base, iframe, object, embed, noscript, template, svg, canvas').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(attr => {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'style' || name === 'class' || name === 'id' ||
            name.startsWith('data-') || name.startsWith('aria-') ||
            ['itemprop','itemscope','itemtype','contenteditable','hidden'].includes(name)) {
          el.removeAttribute(attr.name);
        }
      });
    });
    text = doc.body ? doc.body.innerText || doc.body.textContent || '' : text;
  }

  // Remove invisible/format controls, bidi overrides/isolation controls,
  // zero-width characters, soft hyphen, BOM and Unicode tag characters.
  // Preserve ordinary whitespace, line breaks and visible punctuation.
  text = text
    .replace(/[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g, '')
    .replace(/[\u{E0000}-\u{E007F}]/gu, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return text;
}
updateTextCounts();
