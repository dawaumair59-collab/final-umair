import multer from "multer";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE_MB   = 5;
const MAX_FILE_SIZE      = MAX_FILE_SIZE_MB * 1024 * 1024; // bytes

/**
 * memoryStorage keeps the file in a Buffer (req.file.buffer / req.files[n].buffer).
 * We stream it directly to Cloudinary — no temp files written to disk.
 */
const storage = multer.memoryStorage();

/**
 * File filter — rejects anything that isn't JPEG, PNG, or WebP.
 */
function fileFilter(_req, file, cb) {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(`Invalid file type "${file.mimetype}". Allowed: JPEG, PNG, WebP.`),
      false,
    );
  }
}

/**
 * uploadSingle — middleware for uploading one image.
 * Attaches to req.file.
 * Field name in the form must be "image".
 */
export const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
}).single("image");

/**
 * uploadMultiple — middleware for uploading up to 5 images.
 * Attaches to req.files (array).
 * Field name in the form must be "images".
 */
export const uploadMultiple = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
}).array("images", 5);

/**
 * Wraps a multer middleware in a Promise so multer errors
 * are caught by async route handlers instead of crashing the server.
 *
 * Usage:
 *   await runMulter(uploadSingle, req, res);
 */
export function runMulter(multerMiddleware, req, res) {
  return new Promise((resolve, reject) => {
    multerMiddleware(req, res, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}
