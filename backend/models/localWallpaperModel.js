const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const dataFile = path.join(__dirname, '..', 'data', 'wallpapers.json');

function readAll() {
  const contents = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(contents);
}

function writeAll(items) {
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2));
}

module.exports = {
  getAll(type) {
    const items = readAll().sort((a, b) => b.createdAt - a.createdAt);
    return type && type !== 'all' ? items.filter((item) => item.type === type) : items;
  },

  getById(id) {
    return readAll().find((item) => item.id === id) || null;
  },

  create(data) {
    const items = readAll();
    const item = { id: crypto.randomUUID(), createdAt: Date.now(), ...data };
    items.unshift(item);
    writeAll(items);
    return item;
  },

  remove(id) {
    const items = readAll();
    const item = items.find((wallpaper) => wallpaper.id === id);
    if (!item) return null;
    writeAll(items.filter((wallpaper) => wallpaper.id !== id));
    return item;
  }
};
