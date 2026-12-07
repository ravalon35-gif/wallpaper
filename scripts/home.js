const state = { tab: 'all', items: [] };

const grid = document.getElementById('grid');
const tabs = document.getElementById('tabs');
const sectionTitle = document.getElementById('sectionTitle');
const sectionCount = document.getElementById('sectionCount');
const heroCount = document.getElementById('heroCount');

const TITLES = { all: 'All wallpapers', image: 'Images', video: 'Videos' };

function showSkeleton() {
  grid.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const s = document.createElement('div');
    s.className = 'card skeleton';
    grid.appendChild(s);
  }
}

function render() {
  const list =
    state.tab === 'all' ? state.items : state.items.filter((w) => w.type === state.tab);

  sectionTitle.textContent = TITLES[state.tab];
  sectionCount.textContent = `${list.length} ${list.length === 1 ? 'item' : 'items'}`;
  grid.innerHTML = '';

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty">
        <h3>Nothing here yet</h3>
        <p>Upload an image or video from your gallery to get started.</p>
        <a href="/upload" class="btn">Upload wallpaper</a>
      </div>`;
    return;
  }

  list.forEach((item, i) => grid.appendChild(createCard(item, i)));
}

function setTab(tab) {
  state.tab = tab;
  const buttons = [...tabs.querySelectorAll('.seg-btn')];
  buttons.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  tabs.style.setProperty('--idx', buttons.findIndex((b) => b.dataset.tab === tab));
  render();
}

tabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (btn && btn.dataset.tab !== state.tab) setTab(btn.dataset.tab);
});

async function init() {
  showSkeleton();
  try {
    state.items = await API.list();
  } catch (err) {
    toast(err.message || 'Could not load wallpapers');
  }
  countUp(heroCount, state.items.length);
  render();
}

init();