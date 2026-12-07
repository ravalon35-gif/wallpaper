const controller = require('../backend/controllers/wallpaperController');

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return controller.list(req, res);
  if (req.method === 'POST') return controller.create(req, res);
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
};
