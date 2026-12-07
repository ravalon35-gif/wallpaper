const API = {
  async request(url, options) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  },

  list(type) {
    const q = type && type !== 'all' ? `?type=${type}` : '';
    return this.request(`/api/wallpapers${q}`);
  },

  get(id) {
    return this.request(`/api/wallpapers/${id}`);
  },

  remove(id, adminKey) {
    return this.request(`/api/wallpapers/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-key': adminKey }
    });
  },
};