import { upload as uploadToBlob } from '@vercel/blob/client';

const MAX_SIZE = 100 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
];

const input = document.getElementById('fileInput');
const dropzone = document.getElementById('dropzone');
const dropEmpty = document.getElementById('dropEmpty');
const dropPreview = document.getElementById('dropPreview');
const titleInput = document.getElementById('titleInput');
const fileMeta = document.getElementById('fileMeta');
const metaName = document.getElementById('metaName');
const metaSize = document.getElementById('metaSize');
const progress = document.getElementById('progress');
const progressBar = document.getElementById('progressBar');
const uploadBtn = document.getElementById('uploadBtn');
const publicConsent = document.getElementById('publicConsent');

let selected = null;
let previewUrl = null;

function updateUploadButton() {
  uploadBtn.disabled = !selected || !publicConsent.checked;
}

function setFile(file) {
  if (!file) return;

  if (!ALLOWED_TYPES.includes(file.type)) {
    return toast('Choose a supported image or video format');
  }
  if (file.size > MAX_SIZE) {
    return toast('File is larger than 100 MB');
  }

  selected = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);

  const isVideo = file.type.startsWith('video/');
  dropPreview.innerHTML = isVideo
    ? `<video src="${previewUrl}" autoplay muted loop playsinline></video>`
    : `<img src="${previewUrl}" alt="Preview" />`;

  dropEmpty.hidden = true;
  dropPreview.hidden = false;
  dropzone.classList.add('has-file');

  if (!titleInput.value) titleInput.value = file.name.replace(/\.[^.]+$/, '');
  metaName.textContent = file.name;
  metaSize.textContent = formatSize(file.size);
  fileMeta.hidden = false;
  updateUploadButton();
}

input.addEventListener('change', () => setFile(input.files[0]));
publicConsent.addEventListener('change', updateUploadButton);

// Drag and drop (desktop)
['dragenter', 'dragover'].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  })
);
['dragleave', 'drop'].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
  })
);
dropzone.addEventListener('drop', (e) => setFile(e.dataTransfer.files[0]));

async function upload(file, title) {
  const configResponse = await fetch('/api/config');
  const config = await configResponse.json();
  if (!configResponse.ok) throw new Error(config.error || 'Could not check upload configuration');

  if (config.storage === 'local') {
    const form = new FormData();
    form.append('file', file);
    form.append('title', title);
    const response = await fetch('/api/wallpapers/local-upload', {
      method: 'POST',
      body: form
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Upload failed');
    progressBar.style.width = '100%';
    return result;
  }
  if (config.storage !== 'cloud') {
    throw new Error('Cloud storage needs DATABASE_URL and BLOB_READ_WRITE_TOKEN configured');
  }

  const blob = await uploadToBlob(`wallpapers/${file.name}`, file, {
    access: 'public',
    handleUploadUrl: '/api/wallpapers/upload-token',
    onUploadProgress: ({ percentage }) => {
      progressBar.style.width = `${percentage}%`;
    }
  });
  const response = await fetch('/api/wallpapers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: blob.url, title })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Could not save wallpaper details');
  return result;
}

uploadBtn.addEventListener('click', async () => {
  if (!selected) return;

  uploadBtn.disabled = true;
  uploadBtn.textContent = 'Uploading...';
  progress.hidden = false;
  progressBar.style.width = '0';

  try {
    const item = await upload(selected, titleInput.value.trim());
    progressBar.style.width = '100%';
    toast('Uploaded!');
    setTimeout(() => (location.href = `/preview?id=${item.id}`), 500);
  } catch (err) {
    toast(err.message);
    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Upload wallpaper';
    progress.hidden = true;
  }
});