const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = (fileBuffer, folder = 'event-banners') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1200, height: 630, crop: 'fill' }, // standardize to a banner size
          { quality: 'auto' },                         // smart compression
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    uploadStream.end(fileBuffer);
  });
};

module.exports = uploadToCloudinary;