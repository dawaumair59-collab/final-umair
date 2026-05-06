import { v2 as cloudinary } from "cloudinary";

/**
 * Configures the Cloudinary SDK using environment variables.
 * Call this once at server startup (in server.js / app.js).
 *
 * Required env vars:
 *   CLOUDINARY_CLOUD_NAME  — from cloudinary.com → Dashboard
 *   CLOUDINARY_API_KEY     — from cloudinary.com → Dashboard → API Keys
 *   CLOUDINARY_API_SECRET  — from cloudinary.com → Dashboard → API Keys
 */
export function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.warn(
      "⚠️  Cloudinary credentials are missing. Image uploads will not work.\n" +
        "    Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env",
    );
    return;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key:    CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure:     true, // always use https:// URLs
  });

  console.log("✅ Cloudinary configured — cloud:", CLOUDINARY_CLOUD_NAME);
}

/**
 * Upload a file buffer to Cloudinary.
 *
 * @param {Buffer} buffer       - File buffer from multer (memoryStorage)
 * @param {string} folder       - Cloudinary folder path e.g. "prince-rainwear/products"
 * @param {Object} [options]    - Extra Cloudinary upload options
 * @returns {Promise<Object>}   - Cloudinary upload result
 */
export function uploadToCloudinary(buffer, folder, options = {}) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        // Auto-select best format (WebP for Chrome, JPEG for others)
        fetch_format: "auto",
        // Auto compression while maintaining visual quality
        quality: "auto",
        // Cap width at 1200px — sufficient for product images, saves bandwidth
        transformation: [{ width: 1200, crop: "limit" }],
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );
    uploadStream.end(buffer);
  });
}

/**
 * Delete an image from Cloudinary by its public_id.
 * Useful when replacing or removing product images.
 *
 * @param {string} publicId  - e.g. "prince-rainwear/products/abc123"
 * @returns {Promise<Object>}
 */
export async function deleteFromCloudinary(publicId) {
  return cloudinary.uploader.destroy(publicId);
}

export { cloudinary };
