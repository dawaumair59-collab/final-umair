import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

const SESSION_KEY = "affiliateRef";

/**
 * useAffiliateTracker
 *
 * Call once at the top of App.jsx (or any top-level component).
 * On every page load it checks for ?ref= in the URL and:
 *   1. Stores the slug in sessionStorage as a client-side backup
 *      (the httpOnly cookie is set by the backend on the same request,
 *       but sessionStorage gives us a readable copy for the checkout form)
 *   2. Removes ?ref= from the URL (replaceState — no browser history entry)
 *      so the link looks clean after landing
 *
 * The stored value is read by useAffiliateRef() at checkout time.
 */
export function useAffiliateTracker() {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (!ref) return;

    const slug = ref.trim().toLowerCase();

    // Basic validation — same rules as the backend middleware
    if (/^[a-z0-9-]{1,50}$/.test(slug)) {
      sessionStorage.setItem(SESSION_KEY, slug);
    }

    // Strip ?ref= from the URL without adding a history entry
    setSearchParams(
      (prev) => {
        prev.delete("ref");
        return prev;
      },
      { replace: true },
    );
  }, []); // run once on mount
}

/**
 * useAffiliateRef
 *
 * Returns the affiliate slug stored in sessionStorage, or null.
 * Use this in your checkout form to populate the affiliateSlug field
 * sent to POST /api/orders/place.
 *
 * Usage:
 *   const affiliateSlug = useAffiliateRef();
 *   // Then include in order payload:
 *   { ..., affiliateSlug }
 */
export function useAffiliateRef() {
  return sessionStorage.getItem(SESSION_KEY) ?? null;
}

/**
 * clearAffiliateRef
 *
 * Call this after a successful order placement to clean up sessionStorage.
 * The backend clears the httpOnly cookie — this cleans the JS-readable backup.
 */
export function clearAffiliateRef() {
  sessionStorage.removeItem(SESSION_KEY);
}
