require('dotenv').config();
const express = require('express');
const path = require('path');

const wallpaperRoutes = require('./routes/wallpaperRoutes');
const authRoutes = require('./routes/authRoutes');
const wallpaperController = require('./controllers/wallpaperController');

const app = express();
const ROOT = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Static folders
app.use('/styles', express.static(path.join(ROOT, 'styles')));
app.use('/scripts', express.static(path.join(ROOT, 'scripts')));
app.use('/assets', express.static(path.join(ROOT, 'assets')));
app.use('/partials', express.static(path.join(ROOT, 'templates', 'partials')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API
app.get('/api/config', wallpaperController.storageConfig);
app.use('/api/wallpapers', wallpaperRoutes);
app.use('/api/auth', authRoutes);

// Pages
const page = (file) => (req, res) =>
  res.sendFile(path.join(ROOT, 'templates', file));

app.get('/', page('index.html'));
app.get('/upload', page('upload.html'));
app.get('/preview', page('preview.html'));
app.get('/login', page('login.html'));
app.get('/signup', page('signup.html'));
app.use(express.static(ROOT));

// Keep API errors readable during local development.
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.statusCode || 500).json({ error: err.message || 'Something went wrong' });
});

// 0.0.0.0 so your phone can open it on the same Wi-Fi
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Running on http://localhost:${PORT}`);
});