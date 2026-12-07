const id = new URLSearchParams(location.search).get('id');

const stage = document.getElementById('stage');
const mediaWrap = document.getElementById('mediaWrap');
const views = document.getElementById('views');
const itemTitle = document.getElementById('itemTitle');
const itemMeta = document.getElementById('itemMeta');
const downloadBtn = document.getElementById('downloadBtn');
const deleteBtn = document.getElementById('deleteBtn');
let storageMode = 'unconfigured';

stage.dataset.view = 'clean';

// Fake home screen icons
document.getElementById('homeGrid').innerHTML = '<i></i>'.repeat(16);

// Lock screen clock
function updateClock() {
  const now = new Date();
  document.getElementById('lockTime').textContent = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  document.getElementById('lockDate').textContent = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}
updateClock();
setInterval(updateClock, 30000);

// View switch: clean / lock / home
views.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;

  const buttons = [...views.querySelectorAll('.seg-btn')];
  buttons.forEach((b) => b.classList.toggle('active', b === btn));
  views.style.setProperty('--idx', buttons.indexOf(btn));
  stage.dataset.view = btn.dataset.view;
});

function showMedia(item) {
  const isVideo = item.type === 'video';
  mediaWrap.innerHTML = isVideo
    ? `<video src="${item.url}" autoplay muted loop playsinline></video>`
    : `<img src="${item.url}" alt="${escapeHtml(item.title)}" />`;

  itemTitle.textContent = item.title;
  itemMeta.textContent = `${isVideo ? 'Video' : 'Image'} · ${formatSize(item.size)}`;

  const ext = item.url.split('.').pop();
  downloadBtn.href = item.downloadUrl || item.url;
  downloadBtn.setAttribute('download', `${item.title}.${ext}`);
}

async function init() {
  if (!id) return (location.href = '/');

  try {
    const configResponse = await fetch('/api/config');
    const config = await configResponse.json();
    storageMode = config.storage;
    showMedia(await API.get(id));
  } catch (err) {
    toast('Wallpaper not found');
    setTimeout(() => (location.href = '/'), 1200);
  }
}

deleteBtn.addEventListener('click', async () => {
  if (!confirm('Delete this wallpaper?')) return;
  const adminKey = storageMode === 'cloud' ? prompt('Enter the admin key to delete this wallpaper') : '';
  if (storageMode !== 'local' && !adminKey) return;
  try {
    await API.remove(id, adminKey);
    toast('Deleted');
    setTimeout(() => (location.href = '/'), 600);
  } catch (err) {
    toast(err.message);
  }
});

init();