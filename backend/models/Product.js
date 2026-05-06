import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    // --- Basic Info ---
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [200, "Product name cannot exceed 200 characters"],
    },

    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
      // e.g. "mens-blue-raincoat" — used in product page URLs
    },

    description: {
      type: String,
      required: [true, "Product description is required"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },

    // --- Pricing ---
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },

    discountPrice: {
      type: Number,
      min: [0, "Discount price cannot be negative"],
      default: null,
      // If set, this is the selling price — original price is shown struck-through
      validate: {
        validator: function (value) {
          // discountPrice must be less than price
          return value === null || value < this.price;
        },
        message: "Discount price must be less than the original price",
      },
    },

    // --- Category ---
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: ["Men", "Women", "Kids", "Ponchos", "Accessories"],
        message: "Category must be one of: Men, Women, Kids, Ponchos, Accessories",
      },
    },

    // --- Images ---
    images: {
      type: [String],
      default: [],
      // Each entry is a full Cloudinary HTTPS URL
      // e.g. "https://res.cloudinary.com/prince-rainwear/image/upload/v1234/product.jpg"
    },

    // --- Sizes ---
    sizes: {
      type: [String],
      default: [],
      // e.g. ["S", "M", "L", "XL", "XXL"] or ["Free Size"] for ponchos/accessories
      enum: {
        values: ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Free Size"],
        message: "Invalid size value",
      },
    },

    // --- Inventory ---
    stock: {
      type: Number,
      required: [true, "Stock count is required"],
      default: 0,
      min: [0, "Stock cannot be negative"],
    },

    // --- Ratings ---
    ratings: {
      average: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
        // Recalculated whenever a new review is submitted
      },
      count: {
        type: Number,
        default: 0,
        min: 0,
        // Total number of reviews submitted for this product
      },
    },

    // --- Visibility Flags ---
    isFeatured: {
      type: Boolean,
      default: false,
      // true → product appears in the Featured section on the homepage
    },

    isActive: {
      type: Boolean,
      default: true,
      // false → product is hidden from the storefront (soft delete / draft)
    },
  },
  {
    timestamps: true,
    // Automatically adds createdAt and updatedAt fields managed by Mongoose
  },
);

// --- Indexes ---
productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ "ratings.average": -1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ name: "text", description: "text" }); // enables text search

// --- Virtual: effectivePrice ---
// Returns the actual selling price (discountPrice if set, otherwise price)
productSchema.virtual("effectivePrice").get(function () {
  return this.discountPrice !== null && this.discountPrice !== undefined
    ? this.discountPrice
    : this.price;
});

// --- Virtual: discountPercent ---
// Returns the percentage saved (0 if no discount)
productSchema.virtual("discountPercent").get(function () {
  if (!this.discountPrice) return 0;
  return Math.round(((this.price - this.discountPrice) / this.price) * 100);
});

// --- Virtual: inStock ---
productSchema.virtual("inStock").get(function () {
  return this.stock > 0;
});

// --- JSON output ---
productSchema.set("toJSON", {
  virtuals: true, // include virtual fields in API responses
  transform(_doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

productSchema.set("toObject", { virtuals: true });

const Product = mongoose.model("Product", productSchema);

export default Product;
