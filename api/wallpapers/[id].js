const controller = require('../../backend/controllers/wallpaperController');

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return controller.getOne(req, res);
  if (req.method === 'DELETE') return controller.remove(req, res);
  res.setHeader('Allow', 'GET, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
};
