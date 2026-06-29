import cloudinary from '../config/cloudinary.js'

/**
 * Uploads a base64 encoded image string to Cloudinary.
 * @param {string} base64Str Base64 encoded image string (e.g. data:image/png;base64,...)
 * @returns {Promise<string>} The secure URL of the uploaded image.
 */
export async function uploadToCloudinary(base64Str) {
  try {
    const result = await cloudinary.uploader.upload(base64Str, {
      folder: 'bhopalpg',
    })
    return result.secure_url
  } catch (error) {
    console.error('Cloudinary upload error:', error)
    throw error
  }
}