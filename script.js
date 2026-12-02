const fileInput = document.getElementById('fileInput');
const dropzone = document.getElementById('dropzone');
const browseBtn = document.getElementById('browseBtn');
const imageTab = document.getElementById('imageTab');
const videoTab = document.getElementById('videoTab');
const textTab = document.getElementById('textTab');
const textPanel = document.getElementById('textPanel');
const textInput = document.getElementById('textInput');
const cleanTextBtn = document.getElementById('cleanTextBtn');
const downloadTextBtn = document.getElementById('downloadTextBtn');
const wordCount = document.getElementById('wordCount');
const textStatus = document.getElementById('textStatus');
let cleanedTextUrl = null;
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
  [imageTab, videoTab, textTab].forEach(tab => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  const isText = mode === 'text';
  textPanel.classList.toggle('hidden', !isText);
  dropzone.classList.toggle('hidden', isText);
  filePanel.classList.add('hidden');

  if (!isText) {
    document.getElementById('dropTitle').textContent = mode === 'image' ? 'Drop images here' : 'Drop a video here';
    document.getElementById('dropSubtitle').textContent = 'or click to browse your device';
    document.getElementById('formatHint').textContent = mode === 'image'
      ? 'JPG, JPEG, PNG, WebP, BMP'
      : 'MP4, WebM, MOV (browser codec support varies)';
    fileInput.accept = mode === 'image' ? 'image/jpeg,image/png,image/webp,image/bmp' : 'video/*';
    fileInput.multiple = false;
    resetSelection();
  } else {
    resetSelection();
    updateWordCount();
  }
}
imageTab.addEventListener('click', () => setMode('image'));
videoTab.addEventListener('click', () => setMode('video'));
textTab.addEventListener('click', () => setMode('text'));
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
  if (!('MediaRecorder' in window)) {
    throw new Error('This browser does not support MediaRecorder. Use a recent version of Chrome or Edge.');
  }
  if (!HTMLCanvasElement.prototype.captureStream) {
    throw new Error('This browser cannot capture video frames. Please use an up-to-date Chrome or Edge browser.');
  }

  const video = document.createElement('video');
  const sourceUrl = URL.createObjectURL(file);
  let outputStream;
  let sourceStream;
  let recorder;
  let rafId = null;

  try {
    video.src = sourceUrl;
    video.preload = 'auto';
    video.playsInline = true;
    video.controls = false;

    await new Promise((resolve, reject) => {
      video.addEventListener('loadedmetadata', resolve, { once: true });
      video.addEventListener('error', () => reject(new Error('The selected video could not be decoded by this browser.')), { once: true });
      video.load();
    });

    if (!video.videoWidth || !video.videoHeight) {
      throw new Error('Video dimensions could not be detected.');
    }

    await video.play();

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not create the video processing canvas.');

    const canvasStream = canvas.captureStream(30);
    sourceStream = typeof video.captureStream === 'function'
      ? video.captureStream()
      : (typeof video.mozCaptureStream === 'function' ? video.mozCaptureStream() : null);

    const audioTracks = sourceStream ? sourceStream.getAudioTracks() : [];
    outputStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('This browser does not provide a supported WebM recording codec.');

    const chunks = [];
    recorder = new MediaRecorder(outputStream, { mimeType });
    recorder.addEventListener('dataavailable', event => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    });

    const recordingFinished = new Promise((resolve, reject) => {
      recorder.addEventListener('stop', resolve, { once: true });
      recorder.addEventListener('error', () => reject(new Error('The browser encountered an error while recording the cleaned video.')), { once: true });
    });

    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const drawFrame = () => {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      if (duration > 0) showProgress(Math.min(95, Math.round((video.currentTime / duration) * 95)));
      if (!video.ended && !video.paused) rafId = requestAnimationFrame(drawFrame);
    };

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    recorder.start(1000);
    rafId = requestAnimationFrame(drawFrame);

    await new Promise((resolve, reject) => {
      video.addEventListener('ended', resolve, { once: true });
      video.addEventListener('error', () => reject(new Error('Playback failed while processing the video.')), { once: true });
      video.addEventListener('pause', () => {
        if (!video.ended) reject(new Error('Video playback paused before processing finished. Keep this tab active and retry.'));
      }, { once: true });
    });

    if (rafId !== null) cancelAnimationFrame(rafId);
    if (recorder.state !== 'inactive') recorder.stop();
    await recordingFinished;

    const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
    if (!blob.size) throw new Error('The cleaned video is empty. Try another video or browser.');

    const base = file.name.replace(/\.[^.]+$/, '') || 'video';
    makeDownload(blob, `${base}-clean.webm`,
      `Done. Your cleaned video is ready (${formatBytes(blob.size)}). It was re-encoded as WebM; check video and audio playback before sharing.`);
  } finally {
    if (rafId !== null) cancelAnimationFrame(rafId);
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch (_) {}
    }
    if (outputStream) outputStream.getTracks().forEach(track => track.stop());
    if (sourceStream) sourceStream.getTracks().forEach(track => track.stop());
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(sourceUrl);
  }
}

function updateWordCount() {
  const count = textInput.value.trim() ? textInput.value.trim().split(/\s+/u).length : 0;
  wordCount.textContent = `${count.toLocaleString()} / 10,000 words`;
  wordCount.style.color = count > 10000 ? '#d04b5b' : '';
  cleanTextBtn.disabled = count > 10000 || count === 0;
  return count;
}

textInput.addEventListener('input', () => {
  updateWordCount();
  if (cleanedTextUrl) {
    URL.revokeObjectURL(cleanedTextUrl);
    cleanedTextUrl = null;
  }
  downloadTextBtn.removeAttribute('href');
  downloadTextBtn.classList.add('disabled');
  textStatus.textContent = 'Text changed. Clean it again to create a new download.';
});

function removeHiddenTextData(value) {
  return value
    .normalize('NFC')
    // Strip BOM, zero-width characters, soft hyphen, word joiner and bidi controls.
    .replace(/[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/gu, '')
    // Remove non-printing C0/C1 controls except tab, LF and CR.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu, '')
    // Standardize line endings and remove trailing whitespace at line ends.
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

cleanTextBtn.addEventListener('click', () => {
  const count = updateWordCount();
  if (!count) {
    textStatus.textContent = 'Paste or type some text first.';
    return;
  }
  if (count > 10000) {
    textStatus.textContent = 'Text exceeds the 10,000-word limit.';
    return;
  }

  const before = textInput.value;
  const cleaned = removeHiddenTextData(before);
  textInput.value = cleaned;
  updateWordCount();

  if (cleanedTextUrl) URL.revokeObjectURL(cleanedTextUrl);
  const blob = new Blob([cleaned], { type: 'text/plain;charset=utf-8' });
  cleanedTextUrl = URL.createObjectURL(blob);
  downloadTextBtn.href = cleanedTextUrl;
  downloadTextBtn.download = 'cleaned-text.txt';
  downloadTextBtn.classList.remove('disabled');

  const removed = before.length - cleaned.length;
  textStatus.textContent = `Cleaned successfully. ${removed > 0 ? `${removed} hidden/control or trailing characters removed.` : 'No supported hidden characters were detected.'}`;
});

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
