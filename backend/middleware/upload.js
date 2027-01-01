const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { Readable } = require('stream');
const { CircuitBreaker } = require('../utils/circuitBreaker');

const uploadBreaker = new CircuitBreaker('cloudinary', { failureThreshold: 5, cooldownMs: 30000 });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const allowedExt = /\.(jpe?g|png|webp|gif)$/i;
  if (allowedMimes.includes(file.mimetype) && allowedExt.test(file.originalname || '')) cb(null, true);
  else cb(new Error('Only image files (jpg, png, webp, gif) are allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024 },
});

const videoFileFilter = (req, file, cb) => {
  const allowedMimes = ['video/mp4', 'video/webm', 'video/quicktime'];
  const allowedExt = /\.(mp4|webm|mov)$/i;
  if (allowedMimes.includes(file.mimetype) && allowedExt.test(file.originalname || '')) cb(null, true);
  else cb(new Error('Only video files (mp4, webm, mov) are allowed'), false);
};

const uploadVideo = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: { fileSize: 80 * 1024 * 1024 },
});

function uploadToCloudinary(file, options = {}) {
  const opts = {
    folder: options.folder || 'wearout/blogs',
    timeout: options.timeout || 15000,
    resource_type: options.resourceType || 'image',
    transformation: options.transformation || [
      { width: 1200, height: 630, crop: 'limit' },
      { fetch_format: 'auto', quality: 'auto:good' },
    ],
  };
  return uploadBreaker.run(() => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      opts,
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    Readable.from(file.buffer).pipe(stream);
  }));
}

module.exports = upload;
module.exports.uploadToCloudinary = uploadToCloudinary;
module.exports.uploadVideo = uploadVideo;
