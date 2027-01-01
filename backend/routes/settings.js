const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/settingsController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadToCloudinary, uploadVideo } = require('../middleware/upload');

router.get('/', ctrl.publicSettings);
router.get('/admin', protect, ctrl.adminGet);
router.put('/admin', protect, ctrl.adminSet);

// Admin: upload a home-page image (hero / section banners)
router.post('/admin/upload', protect, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const result = await uploadToCloudinary(req.file, {
      folder: 'wearout/site',
      transformation: [
        { width: 2000, crop: 'limit' },
        { fetch_format: 'auto', quality: 'auto:good' },
      ],
    });
    res.json({ url: result.secure_url, publicId: result.public_id });
  } catch (err) {
    res.status(500).json({ message: 'Upload failed' });
  }
});

// Admin: upload a site background video (mp4/webm/mov, up to 80 MB)
router.post('/admin/upload-media', protect, uploadVideo.single('video'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No video uploaded' });
    const result = await uploadToCloudinary(req.file, {
      folder: 'wearout/site',
      resourceType: 'video',
      timeout: 90000,
      transformation: [{ quality: 'auto:good' }],
    });
    res.json({ url: result.secure_url, publicId: result.public_id });
  } catch (err) {
    res.status(500).json({ message: 'Video upload failed' });
  }
});

module.exports = router;
