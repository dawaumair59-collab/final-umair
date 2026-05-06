import { Router } from "express";
import { authenticate, isAdmin } from "../middleware/auth.js";
import { uploadSingle, uploadMultiple, runMulter } from "../middleware/multer.js";
import { uploadToCloudinary } from "../config/cloudinary.js";

const router = Router();

const PRODUCT_FOLDER = "prince-rainwear/products";

/**
 * POST /api/upload/image
 * Admin only — upload a single product image to Cloudinary.
 *
 * Request:  multipart/form-data
 *   field "image" — one image file (JPEG / PNG / WebP, max 5 MB)
 *
 * Response:
 *   {
 *     success: true,
 *     url:      "https://res.cloudinary.com/.../image.webp",   ← save this to Product.images
 *     publicId: "prince-rainwear/products/abc123",             ← save if you need to delete later
 *     width, height, format, bytes
 *   }
 */
router.post("/image", authenticate, isAdmin, async (req, res) => {
  try {
    // Run multer — wrapping in a promise lets us catch its errors cleanly
    await runMulter(uploadSingle, req, res);

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file received. Send the image under the field name "image".',
      });
    }

    const result = await uploadToCloudinary(req.file.buffer, PRODUCT_FOLDER);

    res.status(200).json({
      success:  true,
      url:      result.secure_url,
      publicId: result.public_id,
      width:    result.width,
      height:   result.height,
      format:   result.format,
      bytes:    result.bytes,
    });
  } catch (err) {
    // Multer validation errors (wrong type, too large)
    if (err.message?.includes("Invalid file type") || err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "File too large. Maximum size is 5 MB."
            : err.message,
      });
    }
    console.error("Single upload error:", err);
    res.status(500).json({ success: false, message: "Image upload failed. Please try again." });
  }
});

/**
 * POST /api/upload/images
 * Admin only — upload up to 5 product images at once.
 *
 * Request:  multipart/form-data
 *   field "images" — 1–5 image files (JPEG / PNG / WebP, max 5 MB each)
 *
 * Response:
 *   {
 *     success: true,
 *     count: 3,
 *     images: [
 *       { url, publicId, width, height, format, bytes },
 *       ...
 *     ]
 *   }
 */
router.post("/images", authenticate, isAdmin, async (req, res) => {
  try {
    await runMulter(uploadMultiple, req, res);

    if (!req.files?.length) {
      return res.status(400).json({
        success: false,
        message: 'No files received. Send images under the field name "images" (max 5).',
      });
    }

    // Upload all files to Cloudinary concurrently
    const uploadResults = await Promise.all(
      req.files.map((file) => uploadToCloudinary(file.buffer, PRODUCT_FOLDER)),
    );

    const images = uploadResults.map((result) => ({
      url:      result.secure_url,
      publicId: result.public_id,
      width:    result.width,
      height:   result.height,
      format:   result.format,
      bytes:    result.bytes,
    }));

    res.status(200).json({
      success: true,
      count:   images.length,
      images,
    });
  } catch (err) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "One or more files exceed the 5 MB limit.",
      });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field name. Use "images" and send a maximum of 5 files.',
      });
    }
    if (err.message?.includes("Invalid file type")) {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("Multi upload error:", err);
    res.status(500).json({ success: false, message: "Image upload failed. Please try again." });
  }
});

export default router;
