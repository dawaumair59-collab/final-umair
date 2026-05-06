import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string;
  size: string;
  quantity: number;
}

interface PromoResult {
  valid: boolean;
  discountPercent: number;
  discountAmount: number;
  message: string;
}

interface CartSummary {
  subtotal: number;
  discountAmount: number;
  shipping: number;
  total: number;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string) => void;
  updateQty: (productId: string, size: string, qty: number) => void;
  clearCart: () => void;
  promoCode: string;
  setPromoCode: (code: string) => void;
  promoResult: PromoResult | null;
  applyPromo: () => Promise<void>;
  clearPromo: () => void;
  summary: CartSummary;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_CHARGE = 99;
const STORAGE_KEY = "prince-rainwear-cart";
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Context ─────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [isOpen, setIsOpen]           = useState(false);
  const [promoCode, setPromoCode]     = useState("");
  const [promoResult, setPromoResult] = useState<PromoResult | null>(null);

  // Persist cart to localStorage whenever items change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const summary = useCallback((): CartSummary => {
    const subtotal       = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const discountAmount = promoResult?.valid ? promoResult.discountAmount : 0;
    const afterDiscount  = Math.max(0, subtotal - discountAmount);
    const shipping       = afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
    return { subtotal, discountAmount, shipping, total: afterDiscount + shipping };
  }, [items, promoResult])();

  function addItem(newItem: CartItem) {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === newItem.productId && i.size === newItem.size,
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + newItem.quantity };
        return updated;
      }
      return [...prev, newItem];
    });
    setIsOpen(true);
  }

  function removeItem(productId: string, size: string) {
    setItems((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }

  function updateQty(productId: string, size: string, qty: number) {
    if (qty < 1) { removeItem(productId, size); return; }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.size === size ? { ...i, quantity: qty } : i,
      ),
    );
  }

  function clearCart() {
    setItems([]);
    setPromoResult(null);
    setPromoCode("");
  }

  async function applyPromo() {
    if (!promoCode.trim()) return;
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    try {
      const res  = await fetch(`${API_BASE}/orders/validate-promo`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ promoCode: promoCode.trim().toUpperCase(), subtotal }),
      });
      const data = await res.json();
      if (data.success) {
        setPromoResult({
          valid:           true,
          discountPercent: data.discountPercent,
          discountAmount:  data.discountAmount,
          message:         data.message ?? `${data.discountPercent}% off applied!`,
        });
      } else {
        setPromoResult({ valid: false, discountPercent: 0, discountAmount: 0, message: data.message ?? "Invalid promo code." });
      }
    } catch {
      setPromoResult({ valid: false, discountPercent: 0, discountAmount: 0, message: "Could not validate code. Try again." });
    }
  }

  function clearPromo() {
    setPromoCode("");
    setPromoResult(null);
  }

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        promoCode,
        setPromoCode,
        promoResult,
        applyPromo,
        clearPromo,
        summary,
        isOpen,
        openCart:  () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within <CartProvider>");
  return ctx;
}
