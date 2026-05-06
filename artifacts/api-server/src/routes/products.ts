import { Router } from "express";
import Product from "../models/Product";
import { protect, adminOnly } from "../middlewares/auth";

const router = Router();

router.get("/categories/list", async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    res.json({ categories });
  } catch (err) {
    req.log.error({ err }, "List categories error");
    res.status(500).json({ message: "Failed to fetch categories." });
  }
});

router.get("/", async (req, res) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      page = "1",
      limit = "12",
      sort = "newest",
    } = req.query as Record<string, string>;

    const query: Record<string, unknown> = {};

    if (category) query["category"] = category;
    if (search) query["$text"] = { $search: search };
    if (minPrice || maxPrice) {
      query["price"] = {};
      if (minPrice) (query["price"] as Record<string, number>)["$gte"] = Number(minPrice);
      if (maxPrice) (query["price"] as Record<string, number>)["$lte"] = Number(maxPrice);
    }

    const sortMap: Record<string, Record<string, number>> = {
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      popular: { numReviews: -1 },
    };
    const sortOption = sortMap[sort] ?? sortMap["newest"]!;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortOption).skip(skip).limit(limitNum),
      Product.countDocuments(query),
    ]);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "List products error");
    res.status(500).json({ message: "Failed to fetch products." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params["id"]);
    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }
    res.json(product);
  } catch (err) {
    req.log.error({ err }, "Get product error");
    res.status(500).json({ message: "Failed to fetch product." });
  }
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    req.log.error({ err }, "Create product error");
    res.status(500).json({ message: "Failed to create product." });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params["id"], req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }
    res.json(product);
  } catch (err) {
    req.log.error({ err }, "Update product error");
    res.status(500).json({ message: "Failed to update product." });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params["id"]);
    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }
    res.json({ message: "Product deleted successfully." });
  } catch (err) {
    req.log.error({ err }, "Delete product error");
    res.status(500).json({ message: "Failed to delete product." });
  }
});

export default router;
