const multer = require('multer');
const AppError = require('../utils/AppError');

// Store the file in memory (as a Buffer), not on disk.

const storage = multer.memoryStorage();

// Only accept image files
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true); // accept
  } else {
    cb(new AppError('Only image files are allowed', 400), false); // reject
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

module.exports = upload;