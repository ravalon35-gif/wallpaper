const router = require('express').Router();
const ctrl = require('../controllers/wallpaperController');
const localUpload = require('../middleware/localUpload');

router.get('/', ctrl.list);
router.post('/local-upload', localUpload, ctrl.create);
router.post('/upload-token', ctrl.uploadToken);
router.post('/', ctrl.create);
router.get('/:id', ctrl.getOne);
router.delete('/:id', ctrl.remove);

module.exports = router;