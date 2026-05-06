import { Router } from "express";
import multer from "multer";
import { cloudinary } from "../lib/cloudinary";
import { protect, adminOnly } from "../middlewares/auth";

const router = Router();

const storage = multer.memoryStorage();
const upload  = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 10 },
  fileFilter(_req, file, cb) {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error("Only JPG, JPEG, PNG and WEBP images are allowed"));
      return;
    }
    cb(null, true);
  },
});

function uploadToCloudinary(buffer: Buffer, originalname: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const publicId = `prince-rainwear/${Date.now()}-${originalname.replace(/\.[^.]+$/, "")}`;
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id:      publicId,
        resource_type:  "image",
        timeout:        120_000,
        transformation: [
          { width: 1200, quality: "auto:good", fetch_format: "auto", crop: "limit" },
        ],
        eager: [
          { width: 800, quality: "auto:good", fetch_format: "auto", crop: "limit" },
          { width: 400, quality: "auto:eco",  fetch_format: "auto", crop: "limit" },
        ],
        eager_async: true,
      },
      (error, result) => {
        if (error || !result) reject(error ?? new Error("Upload failed"));
        else resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

router.post("/images", protect, adminOnly, upload.array("images", 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files?.length) {
      res.status(400).json({ message: "No images provided." });
      return;
    }

    const urls = await Promise.all(
      files.map((f) => uploadToCloudinary(f.buffer, f.originalname)),
    );

    res.json({ urls, success: true });
  } catch (err) {
    req.log.error({ err }, "Image upload error");
    const msg = err instanceof Error ? err.message : "Image upload failed.";
    res.status(500).json({ message: msg });
  }
});

router.post("/image", protect, adminOnly, upload.single("image"), async (req, res) => {
  try {
    let url: string;

    if (req.file) {
      url = await uploadToCloudinary(req.file.buffer, req.file.originalname);
    } else if (req.body?.imageBase64) {
      const result = await cloudinary.uploader.upload(req.body.imageBase64 as string, {
        folder:         "prince-rainwear",
        resource_type:  "image",
        timeout:        120_000,
        transformation: [
          { width: 1200, quality: "auto:good", fetch_format: "auto", crop: "limit" },
        ],
      });
      url = result.secure_url;
    } else {
      res.status(400).json({ message: "No image provided." });
      return;
    }

    res.json({ url, success: true });
  } catch (err) {
    req.log.error({ err }, "Image upload error");
    const msg = err instanceof Error ? err.message : "Image upload failed.";
    res.status(500).json({ message: msg });
  }
});

export default router;
