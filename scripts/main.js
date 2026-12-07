// Loads shared HTML partials (header, bottom nav) into [data-include] slots
async function includePartials() {
  const slots = document.querySelectorAll('[data-include]');

  await Promise.all(
    [...slots].map(async (slot) => {
      const res = await fetch(slot.dataset.include);
      slot.innerHTML = await res.text();
      slot.style.display = 'contents';

      // Header options
      const title = slot.querySelector('#pageTitle');
      if (title) title.textContent = slot.dataset.title || '';

      const back = slot.querySelector('#backBtn');
      if (back) {
        if (slot.dataset.back === 'false') back.style.visibility = 'hidden';
        back.addEventListener('click', () => history.back());
      }

      const action = slot.querySelector('#headerAction');
      if (action && slot.dataset.action === 'false') action.style.visibility = 'hidden';

      // Bottom nav: highlight current page
      slot.querySelectorAll('.nav-item').forEach((item) => {
        if (item.dataset.path === location.pathname) item.classList.add('active');
      });
    })
  );
}

const partialsReady = includePartials();