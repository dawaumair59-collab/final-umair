import Product from "../models/Product.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;

const SORT_MAP = {
  newest:     { createdAt: -1 },
  popular:    { "ratings.average": -1, "ratings.count": -1 },
  price_asc:  { price: 1 },
  price_desc: { price: -1 },
};

// ---------------------------------------------------------------------------
// GET /api/products
// Public — returns paginated, filtered, sorted product list.
// Only returns isActive: true products.
// ---------------------------------------------------------------------------
export async function getProducts(req, res) {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      sort = "newest",
      search,
      page = "1",
      limit = String(DEFAULT_LIMIT),
      featured,
    } = req.query;

    // --- Build filter ---
    const filter = { isActive: true };

    if (category) {
      const validCategories = ["Men", "Women", "Kids", "Ponchos", "Accessories"];
      if (!validCategories.includes(category)) {
        return res.status(400).json({ success: false, message: "Invalid category value." });
      }
      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) {
        const min = Number(minPrice);
        if (isNaN(min) || min < 0) {
          return res.status(400).json({ success: false, message: "Invalid minPrice." });
        }
        filter.price.$gte = min;
      }
      if (maxPrice !== undefined) {
        const max = Number(maxPrice);
        if (isNaN(max) || max < 0) {
          return res.status(400).json({ success: false, message: "Invalid maxPrice." });
        }
        filter.price.$lte = max;
      }
    }

    if (search) {
      // Full-text search using the text index on (name, description)
      filter.$text = { $search: search };
    }

    if (featured === "true") {
      filter.isFeatured = true;
    }

    // --- Sort ---
    const sortOption = SORT_MAP[sort] ?? SORT_MAP.newest;

    // --- Pagination ---
    const pageNum  = Math.max(1, parseInt(page, 10)  || 1);
    const limitNum = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit, 10) || DEFAULT_LIMIT));
    const skip     = (pageNum - 1) * limitNum;

    // --- Query ---
    const [products, totalCount] = await Promise.all([
      Product.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .select("-__v"),
      Product.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalCount / limitNum);

    res.status(200).json({
      success: true,
      totalCount,
      totalPages,
      currentPage: pageNum,
      limit: limitNum,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
      products,
    });
  } catch (err) {
    console.error("getProducts error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch products." });
  }
}

// ---------------------------------------------------------------------------
// GET /api/products/:slug
// Public — returns a single active product by its URL slug.
// ---------------------------------------------------------------------------
export async function getProductBySlug(req, res) {
  try {
    const { slug } = req.params;

    const product = await Product.findOne({ slug, isActive: true });

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    res.status(200).json({ success: true, product });
  } catch (err) {
    console.error("getProductBySlug error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch product." });
  }
}

// ---------------------------------------------------------------------------
// POST /api/products
// Admin only — create a new product.
// ---------------------------------------------------------------------------
export async function createProduct(req, res) {
  try {
    const {
      name,
      slug,
      description,
      price,
      discountPrice,
      category,
      images,
      sizes,
      stock,
      isFeatured,
      isActive,
    } = req.body;

    // --- Required field check ---
    if (!name || !slug || !description || price === undefined || !category || stock === undefined) {
      return res.status(400).json({
        success: false,
        message: "name, slug, description, price, category, and stock are required.",
      });
    }

    // --- Slug uniqueness check (gives a cleaner error than Mongo's duplicate key) ---
    const existing = await Product.findOne({ slug });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A product with slug "${slug}" already exists.`,
      });
    }

    const product = await Product.create({
      name,
      slug,
      description,
      price,
      discountPrice: discountPrice ?? null,
      category,
      images: images ?? [],
      sizes: sizes ?? [],
      stock,
      isFeatured: isFeatured ?? false,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({ success: true, message: "Product created.", product });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(" ") });
    }
    console.error("createProduct error:", err);
    res.status(500).json({ success: false, message: "Failed to create product." });
  }
}

// ---------------------------------------------------------------------------
// PUT /api/products/:id
// Admin only — update an existing product by its MongoDB _id.
// ---------------------------------------------------------------------------
export async function updateProduct(req, res) {
  try {
    const { id } = req.params;

    // If slug is being changed, ensure the new slug isn't taken by another product
    if (req.body.slug) {
      const conflict = await Product.findOne({ slug: req.body.slug, _id: { $ne: id } });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Slug "${req.body.slug}" is already used by another product.`,
        });
      }
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true },
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    res.status(200).json({ success: true, message: "Product updated.", product });
  } catch (err) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(" ") });
    }
    console.error("updateProduct error:", err);
    res.status(500).json({ success: false, message: "Failed to update product." });
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/products/:id
// Admin only — soft-delete by setting isActive: false.
// Hard delete is intentionally avoided to preserve order history references.
// ---------------------------------------------------------------------------
export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    const product = await Product.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true },
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    res.status(200).json({
      success: true,
      message: `Product "${product.name}" has been deactivated.`,
    });
  } catch (err) {
    console.error("deleteProduct error:", err);
    res.status(500).json({ success: false, message: "Failed to delete product." });
  }
}
