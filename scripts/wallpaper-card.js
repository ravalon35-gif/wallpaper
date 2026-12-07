const ICONS = {
  image:
    '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 9"/></svg>',
  video:
    '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>',
};

// Play videos only while visible (saves battery, keeps scrolling smooth)
const videoObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const v = entry.target;
      if (entry.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
  },
  { threshold: 0.4 }
);

function createCard(item, index = 0) {
  const a = document.createElement('a');
  a.className = 'card';
  a.href = `/preview?id=${item.id}`;
  a.style.setProperty('--i', Math.min(index, 10));

  const isVideo = item.type === 'video';
  const media = document.createElement(isVideo ? 'video' : 'img');
  media.className = 'card-media';
  media.src = item.url;

  if (isVideo) {
    media.muted = true;
    media.loop = true;
    media.playsInline = true;
    media.preload = 'metadata';
    media.addEventListener('loadeddata', () => media.classList.add('loaded'));
    videoObserver.observe(media);
  } else {
    media.loading = 'lazy';
    media.alt = item.title;
    media.addEventListener('load', () => media.classList.add('loaded'));
  }

  a.appendChild(media);
  a.insertAdjacentHTML(
    'beforeend',
    `<div class="card-badge">${ICONS[item.type]}</div>
     <div class="card-info">
       <h3>${escapeHtml(item.title)}</h3>
       <span>${formatSize(item.size)}</span>
     </div>`
  );

  return a;
}