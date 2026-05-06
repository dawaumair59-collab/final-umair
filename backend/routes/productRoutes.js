import { Router } from "express";
import {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { authenticate, isAdmin } from "../middleware/auth.js";

const router = Router();

/**
 * GET /api/products
 * Public — paginated product listing with optional filters.
 *
 * Query params:
 *   category    string   "Men" | "Women" | "Kids" | "Ponchos" | "Accessories"
 *   minPrice    number   minimum price filter
 *   maxPrice    number   maximum price filter
 *   sort        string   "newest" (default) | "price_asc" | "price_desc" | "popular"
 *   search      string   full-text search on name + description
 *   page        number   page number (default: 1)
 *   limit       number   results per page (default: 12, max: 48)
 *   featured    boolean  "true" to return only homepage-featured products
 *
 * Response:
 *   { success, totalCount, totalPages, currentPage, limit,
 *     hasNextPage, hasPrevPage, products[] }
 */
router.get("/", getProducts);

/**
 * GET /api/products/:slug
 * Public — fetch one active product by its URL-friendly slug.
 *
 * Response:
 *   { success, product }
 */
router.get("/:slug", getProductBySlug);

/**
 * POST /api/products
 * Admin only — create a new product.
 *
 * Body: { name, slug, description, price, discountPrice?,
 *         category, images?, sizes?, stock, isFeatured?, isActive? }
 *
 * Response:
 *   { success, message, product }
 */
router.post("/", authenticate, isAdmin, createProduct);

/**
 * PUT /api/products/:id
 * Admin only — update any fields of an existing product.
 *
 * Param: id — MongoDB ObjectId of the product
 * Body:  any subset of product fields
 *
 * Response:
 *   { success, message, product }
 */
router.put("/:id", authenticate, isAdmin, updateProduct);

/**
 * DELETE /api/products/:id
 * Admin only — soft-delete (sets isActive: false).
 * Hard delete is avoided to keep order history references intact.
 *
 * Param: id — MongoDB ObjectId of the product
 *
 * Response:
 *   { success, message }
 */
router.delete("/:id", authenticate, isAdmin, deleteProduct);

export default router;
