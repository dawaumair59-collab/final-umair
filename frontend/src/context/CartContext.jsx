import { createContext, useContext, useReducer, useEffect, useCallback } from "react";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const CART_STORAGE_KEY  = "prince_rainwear_cart";
const PROMO_STORAGE_KEY = "prince_rainwear_promo";
const FREE_SHIPPING_THRESHOLD = 999; // ₹999+ gets free shipping
const SHIPPING_CHARGE         = 99;  // flat ₹99 below threshold

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded or private browsing — fail silently
  }
}

// Unique key per cart line: product id + size combo
function lineKey(productId, size) {
  return `${productId}::${size ?? "one-size"}`;
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------
const ACTIONS = {
  ADD:             "ADD",
  REMOVE:          "REMOVE",
  UPDATE_QTY:      "UPDATE_QTY",
  CLEAR:           "CLEAR",
  APPLY_PROMO:     "APPLY_PROMO",
  REMOVE_PROMO:    "REMOVE_PROMO",
};

function cartReducer(state, action) {
  switch (action.type) {

    case ACTIONS.ADD: {
      const { product, size, quantity } = action.payload;
      const key = lineKey(product._id ?? product.id, size);
      const existing = state.items.find((i) => i.key === key);

      if (existing) {
        // Increment quantity if item already in cart
        return {
          ...state,
          items: state.items.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + quantity } : i,
          ),
        };
      }

      return {
        ...state,
        items: [
          ...state.items,
          {
            key,
            productId:    product._id ?? product.id,
            name:         product.name,
            slug:         product.slug,
            image:        product.images?.[0] ?? null,
            price:        product.discountPrice ?? product.price, // use effective price
            originalPrice: product.price,
            size:         size ?? null,
            quantity,
          },
        ],
      };
    }

    case ACTIONS.REMOVE: {
      const key = lineKey(action.payload.productId, action.payload.size);
      return { ...state, items: state.items.filter((i) => i.key !== key) };
    }

    case ACTIONS.UPDATE_QTY: {
      const key = lineKey(action.payload.productId, action.payload.size);
      if (action.payload.quantity <= 0) {
        // Remove item if quantity drops to 0 or below
        return { ...state, items: state.items.filter((i) => i.key !== key) };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.key === key ? { ...i, quantity: action.payload.quantity } : i,
        ),
      };
    }

    case ACTIONS.CLEAR:
      return { ...state, items: [], promo: null };

    case ACTIONS.APPLY_PROMO:
      return { ...state, promo: action.payload };

    case ACTIONS.REMOVE_PROMO:
      return { ...state, promo: null };

    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------
function buildInitialState() {
  return {
    items: loadFromStorage(CART_STORAGE_KEY, []),
    promo: loadFromStorage(PROMO_STORAGE_KEY, null),
    // promo shape: { code: "RAHUL10", discountPercent: 10, influencerId: "..." }
  };
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------
const CartContext = createContext(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, buildInitialState);

  // Persist cart items to localStorage whenever they change
  useEffect(() => {
    saveToStorage(CART_STORAGE_KEY, state.items);
  }, [state.items]);

  // Persist promo code separately
  useEffect(() => {
    saveToStorage(PROMO_STORAGE_KEY, state.promo);
  }, [state.promo]);

  // --- Cart actions ---

  const addToCart = useCallback((product, size, quantity = 1) => {
    if (!product || quantity < 1) return;
    dispatch({ type: ACTIONS.ADD, payload: { product, size, quantity } });
  }, []);

  const removeFromCart = useCallback((productId, size) => {
    dispatch({ type: ACTIONS.REMOVE, payload: { productId, size } });
  }, []);

  const updateQuantity = useCallback((productId, size, quantity) => {
    dispatch({ type: ACTIONS.UPDATE_QTY, payload: { productId, size, quantity } });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: ACTIONS.CLEAR });
  }, []);

  // --- Promo code actions ---

  /**
   * applyPromoCode({ code, discountPercent, influencerId })
   * Called after the backend validates the promo code.
   * The frontend doesn't validate promo codes — always verify server-side.
   */
  const applyPromoCode = useCallback((promoData) => {
    dispatch({ type: ACTIONS.APPLY_PROMO, payload: promoData });
  }, []);

  const removePromoCode = useCallback(() => {
    dispatch({ type: ACTIONS.REMOVE_PROMO });
  }, []);

  // --- Computed values ---

  /**
   * getCartTotal()
   * Returns the raw subtotal before any discount or shipping.
   */
  const getCartTotal = useCallback(() => {
    return state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [state.items]);

  /**
   * getCartCount()
   * Returns total number of individual items (sum of all quantities).
   */
  const getCartCount = useCallback(() => {
    return state.items.reduce((sum, item) => sum + item.quantity, 0);
  }, [state.items]);

  /**
   * getPriceSummary()
   * Returns a full breakdown used on Cart and Checkout pages.
   *
   * Returns:
   *   {
   *     subtotal,          // sum of line totals
   *     discountAmount,    // rupees saved via promo code
   *     discountPercent,   // e.g. 10
   *     promoCode,         // e.g. "RAHUL10" or null
   *     shippingCharge,    // 0 if free, else SHIPPING_CHARGE
   *     isFreeShipping,    // true if order qualifies
   *     total,             // final amount to pay
   *   }
   */
  const getPriceSummary = useCallback(() => {
    const subtotal        = getCartTotal();
    const discountPercent = state.promo?.discountPercent ?? 0;
    const discountAmount  = Math.round(subtotal * (discountPercent / 100));
    const afterDiscount   = subtotal - discountAmount;
    const isFreeShipping  = afterDiscount >= FREE_SHIPPING_THRESHOLD;
    const shippingCharge  = isFreeShipping ? 0 : (afterDiscount > 0 ? SHIPPING_CHARGE : 0);
    const total           = afterDiscount + shippingCharge;

    return {
      subtotal,
      discountAmount,
      discountPercent,
      promoCode:     state.promo?.code ?? null,
      shippingCharge,
      isFreeShipping,
      total,
    };
  }, [getCartTotal, state.promo]);

  /**
   * isInCart(productId, size)
   * Returns true if this product+size combo is already in the cart.
   */
  const isInCart = useCallback((productId, size) => {
    const key = lineKey(productId, size);
    return state.items.some((i) => i.key === key);
  }, [state.items]);

  /**
   * getItemQuantity(productId, size)
   * Returns the quantity of a specific cart line (0 if not in cart).
   */
  const getItemQuantity = useCallback((productId, size) => {
    const key = lineKey(productId, size);
    return state.items.find((i) => i.key === key)?.quantity ?? 0;
  }, [state.items]);

  // ---------------------------------------------------------------------------
  const value = {
    // State
    items:    state.items,
    promo:    state.promo,

    // Actions
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    applyPromoCode,
    removePromoCode,

    // Computed
    getCartTotal,
    getCartCount,
    getPriceSummary,
    isInCart,
    getItemQuantity,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
/**
 * useCart()
 * Access cart state and actions from any component.
 *
 * Usage:
 *   const { items, addToCart, getPriceSummary } = useCart();
 */
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside <CartProvider>. Wrap your app in CartProvider.");
  }
  return ctx;
}

export default CartContext;
