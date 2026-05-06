import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Search, Pencil, Trash2, X, Upload, ChevronDown,
  ImageIcon, Loader2, Star, Check,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import { useAdminAuth } from "@/context/AdminAuthContext";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  discountPrice?: number;
  sizes: string[];
  stock: number;
  images: string[];
  featured: boolean;
  isActive: boolean;
  slug?: string;
}

const CATEGORIES = ["Men", "Women", "Kids", "Ponchos", "Accessories"];
const SIZES      = ["S", "M", "L", "XL", "XXL"];

const EMPTY_FORM: Omit<Product, "_id"> = {
  name: "", category: "Men", description: "",
  price: 0, discountPrice: undefined,
  sizes: [], stock: 0,
  images: [], featured: false, isActive: true,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function authHeaders(token: string | null) {
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

function fmt(n: number) { return `₹${n.toLocaleString("en-IN")}`; }

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span style={{
      padding: "3px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700,
      background: active ? "#ECFDF5" : "#fef2f2",
      color: active ? "#065f46" : "#b91c1c",
    }}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function FeaturedBadge() {
  return (
    <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: "#fffbeb", color: "#92400e", display: "inline-flex", alignItems: "center", gap: 3 }}>
      <Star size={10} fill="#f59e0b" color="#f59e0b" /> Featured
    </span>
  );
}

function Skeleton({ w = "100%", h = 18 }: { w?: string | number; h?: number }) {
  return <div style={{ width: w, height: h, background: "#e5e7eb", borderRadius: 6, animation: "prw-pulse 1.4s ease-in-out infinite" }} />;
}

// ─── Image uploader ────────────────────────────────────────────────────────────

function ImageUploader({
  images, onAdd, onRemove, token,
}: {
  images: string[];
  onAdd: (urls: string[]) => void;
  onRemove: (url: string) => void;
  token: string | null;
}) {
  const inputRef    = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress,  setProgress]  = useState(0);
  const [error,     setError]     = useState<string | null>(null);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setProgress(0);
    setError(null);

    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("images", f));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/upload/images`);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 90));
    };

    xhr.onload = () => {
      setProgress(100);
      try {
        if (xhr.status < 200 || xhr.status >= 300) {
          const msg = (() => { try { return JSON.parse(xhr.responseText)?.message; } catch { return null; } })();
          throw new Error(msg ?? `Upload failed (${xhr.status})`);
        }
        const data = JSON.parse(xhr.responseText);
        const urls: string[] = Array.isArray(data.urls) ? data.urls : (Array.isArray(data) ? data : [data.url]);
        onAdd(urls.filter(Boolean));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading(false);
        setProgress(0);
      }
    };

    xhr.onerror = () => {
      setError("Network error — check your connection and try again.");
      setUploading(false);
      setProgress(0);
    };

    xhr.timeout = 120_000;
    xhr.ontimeout = () => {
      setError("Upload timed out. Try a smaller image or check your connection.");
      setUploading(false);
      setProgress(0);
    };

    xhr.send(fd);
  }, [token, onAdd]);

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: images.length ? 10 : 0 }}>
        {images.map((url) => (
          <div key={url} style={{ position: "relative", width: 80, height: 80 }}>
            <img src={url} alt="" style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8, border: "1.5px solid #e5e7eb" }} />
            <button
              type="button"
              onClick={() => onRemove(url)}
              style={{ position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%", background: "#ef4444", color: "#fff", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          style={{ width: 80, height: 80, border: "2px dashed #cbd5e1", borderRadius: 8, background: "#f8fafc", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, cursor: uploading ? "not-allowed" : "pointer", color: "#94a3b8", fontSize: 11, fontWeight: 600 }}
        >
          {uploading ? <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> : <Upload size={18} />}
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </div>

      {/* Progress bar */}
      {uploading && (
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 12, color: "#6b7280" }}>
            <span>Uploading to Cloudinary…</span>
            <span>{progress}%</span>
          </div>
          <div style={{ width: "100%", height: 6, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg,#1565C0,#3b82f6)", borderRadius: 999, transition: "width 0.2s ease" }} />
          </div>
        </div>
      )}

      {error && <p style={{ color: "#ef4444", fontSize: 12, margin: "6px 0 0" }}>{error}</p>}
      <input ref={inputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" multiple style={{ display: "none" }} onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}

// ─── Product Form Modal ────────────────────────────────────────────────────────

function ProductModal({
  product, onClose, token,
}: {
  product: Product | null;
  onClose: () => void;
  token: string | null;
}) {
  const qc = useQueryClient();
  const isEdit = product !== null;

  const [form, setForm] = useState<Omit<Product, "_id">>(
    product ? { ...product } : { ...EMPTY_FORM }
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => { const n = { ...e }; delete n[k as string]; return n; });
  }

  function toggleSize(s: string) {
    set("sizes", form.sizes.includes(s) ? form.sizes.filter((x) => x !== s) : [...form.sizes, s]);
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim())           e.name     = "Product name is required";
    if (!form.price || form.price <= 0) e.price = "Price must be greater than 0";
    if (form.stock < 0)              e.stock    = "Stock cannot be negative";
    return e;
  }

  async function handleSave() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    try {
      const url    = isEdit ? `${API_BASE}/products/${product!._id}` : `${API_BASE}/products`;
      const method = isEdit ? "PUT" : "POST";
      const res    = await fetch(url, {
        method,
        headers: authHeaders(token),
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(`Save failed (${res.status})`);
      await qc.invalidateQueries({ queryKey: ["admin-products"] });
      onClose();
    } catch (err: unknown) {
      setErrors({ _global: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={ms.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={ms.modal}>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}@keyframes prw-slide-in{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}`}</style>

        {/* Header */}
        <div style={ms.header}>
          <h2 style={ms.title}>{isEdit ? "Edit Product" : "Add New Product"}</h2>
          <button onClick={onClose} style={ms.closeBtn}><X size={20} /></button>
        </div>

        {/* Body */}
        <div style={ms.body}>
          {errors._global && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 14px", color: "#b91c1c", fontSize: 13, marginBottom: 16 }}>
              {errors._global}
            </div>
          )}

          <div style={ms.grid2}>
            {/* Product Name */}
            <div style={{ ...ms.field, gridColumn: "1/-1" }}>
              <label style={ms.label}>Product Name <span style={{ color: "#ef4444" }}>*</span></label>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Premium Rain Jacket"
                style={{ ...ms.input, ...(errors.name ? ms.inputErr : {}) }}
              />
              {errors.name && <span style={ms.errText}>{errors.name}</span>}
            </div>

            {/* Category */}
            <div style={ms.field}>
              <label style={ms.label}>Category</label>
              <div style={{ position: "relative" }}>
                <select value={form.category} onChange={(e) => set("category", e.target.value)} style={ms.select}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#9ca3af" }} />
              </div>
            </div>

            {/* Stock */}
            <div style={ms.field}>
              <label style={ms.label}>Stock Count <span style={{ color: "#ef4444" }}>*</span></label>
              <input
                type="number" min={0}
                value={form.stock}
                onChange={(e) => set("stock", parseInt(e.target.value) || 0)}
                style={{ ...ms.input, ...(errors.stock ? ms.inputErr : {}) }}
              />
              {errors.stock && <span style={ms.errText}>{errors.stock}</span>}
            </div>

            {/* Price */}
            <div style={ms.field}>
              <label style={ms.label}>Price (₹) <span style={{ color: "#ef4444" }}>*</span></label>
              <input
                type="number" min={0}
                value={form.price || ""}
                onChange={(e) => set("price", parseFloat(e.target.value) || 0)}
                placeholder="0"
                style={{ ...ms.input, ...(errors.price ? ms.inputErr : {}) }}
              />
              {errors.price && <span style={ms.errText}>{errors.price}</span>}
            </div>

            {/* Discount Price */}
            <div style={ms.field}>
              <label style={ms.label}>Discount Price (₹)</label>
              <input
                type="number" min={0}
                value={form.discountPrice ?? ""}
                onChange={(e) => set("discountPrice", e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="Optional"
                style={ms.input}
              />
            </div>

            {/* Description */}
            <div style={{ ...ms.field, gridColumn: "1/-1" }}>
              <label style={ms.label}>Description</label>
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
                placeholder="Describe the product…"
                style={ms.textarea}
              />
            </div>

            {/* Sizes */}
            <div style={{ ...ms.field, gridColumn: "1/-1" }}>
              <label style={ms.label}>Available Sizes</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {SIZES.map((s) => {
                  const active = form.sizes.includes(s);
                  return (
                    <button
                      key={s} type="button"
                      onClick={() => toggleSize(s)}
                      style={{ width: 44, height: 44, borderRadius: 8, border: `2px solid ${active ? "#1565C0" : "#e2e8f0"}`, background: active ? "#EFF6FF" : "#fff", color: active ? "#1565C0" : "#6b7280", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all .15s", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}
                    >
                      {s}
                      {active && <Check size={9} style={{ position: "absolute", top: 3, right: 3, color: "#1565C0" }} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Images */}
            <div style={{ ...ms.field, gridColumn: "1/-1" }}>
              <label style={ms.label}>Product Images</label>
              <ImageUploader
                images={form.images}
                onAdd={(urls) => set("images", [...form.images, ...urls])}
                onRemove={(url) => set("images", form.images.filter((u) => u !== url))}
                token={token}
              />
            </div>

            {/* Toggles */}
            <div style={{ ...ms.field, display: "flex", alignItems: "center", gap: 12 }}>
              <Toggle label="Featured Product" value={form.featured} onChange={(v) => set("featured", v)} />
            </div>
            <div style={{ ...ms.field, display: "flex", alignItems: "center", gap: 12 }}>
              <Toggle label="Active" value={form.isActive} onChange={(v) => set("isActive", v)} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={ms.footer}>
          <button onClick={onClose} style={ms.cancelBtn}>Cancel</button>
          <button onClick={handleSave} disabled={saving} style={{ ...ms.saveBtn, opacity: saving ? .7 : 1 }}>
            {saving ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Saving…</> : <><Check size={15} /> {isEdit ? "Update Product" : "Add Product"}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
      <div
        onClick={() => onChange(!value)}
        style={{ width: 44, height: 24, borderRadius: 12, background: value ? "#1565C0" : "#e2e8f0", position: "relative", transition: "background .2s", cursor: "pointer", flexShrink: 0 }}
      >
        <div style={{ position: "absolute", top: 3, left: value ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.2)" }} />
      </div>
      <span style={{ fontSize: 14, fontWeight: 500, color: "#374151" }}>{label}</span>
    </label>
  );
}

// ─── Delete Confirm Dialog ─────────────────────────────────────────────────────

function DeleteDialog({ product, onClose, onConfirm, deleting }: {
  product: Product;
  onClose: () => void;
  onConfirm: () => void;
  deleting: boolean;
}) {
  return (
    <div style={ms.overlay}>
      <div style={{ ...ms.modal, maxWidth: 420, animation: "prw-slide-in .2s ease" }}>
        <div style={ms.header}>
          <h2 style={{ ...ms.title, color: "#b91c1c" }}>Delete Product</h2>
          <button onClick={onClose} style={ms.closeBtn}><X size={20} /></button>
        </div>
        <div style={{ padding: "20px 28px" }}>
          <p style={{ margin: "0 0 6px", fontSize: 15, color: "#374151" }}>
            Are you sure you want to delete <strong>"{product.name}"</strong>?
          </p>
          <p style={{ margin: 0, fontSize: 13, color: "#9ca3af" }}>This action cannot be undone.</p>
        </div>
        <div style={ms.footer}>
          <button onClick={onClose} style={ms.cancelBtn}>Cancel</button>
          <button onClick={onConfirm} disabled={deleting} style={{ ...ms.saveBtn, background: "#ef4444", opacity: deleting ? .7 : 1 }}>
            {deleting ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Deleting…</> : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export default function AdminProducts() {
  const { token } = useAdminAuth();
  const qc = useQueryClient();

  const [search,   setSearch]   = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [modal,    setModal]    = useState<"add" | "edit" | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [delTarget, setDelTarget] = useState<Product | null>(null);
  const [deleting,  setDeleting]  = useState(false);

  const { data, isLoading } = useQuery<Product[]>({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/products?limit=200`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to load products");
      const d = await res.json();
      return Array.isArray(d) ? d : (d.products ?? d.data ?? []);
    },
    enabled: !!token,
    staleTime: 30_000,
    placeholderData: [],
  });

  const products = (data ?? []).filter((p) => {
    const nameMatch = p.name.toLowerCase().includes(search.toLowerCase());
    const catMatch  = catFilter === "All" || p.category === catFilter;
    return nameMatch && catMatch;
  });

  async function handleDelete() {
    if (!delTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/products/${delTarget._id}`, {
        method: "DELETE",
        headers: authHeaders(token),
      });
      if (!res.ok) throw new Error(`Delete failed (${res.status})`);
      await qc.invalidateQueries({ queryKey: ["admin-products"] });
      setDelTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout title="Products">
      <style>{`@keyframes prw-pulse{0%,100%{opacity:1}50%{opacity:.45}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes prw-slide-in{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}`}</style>

      {/* ── Toolbar ── */}
      <div style={ps.toolbar}>
        <div style={ps.searchWrap}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            style={ps.searchInput}
          />
        </div>

        <div style={{ position: "relative" }}>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={ps.catSelect}>
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown size={13} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#9ca3af" }} />
        </div>

        <button
          onClick={() => { setSelected(null); setModal("add"); }}
          style={ps.addBtn}
        >
          <Plus size={16} /> Add New Product
        </button>
      </div>

      {/* ── Count ── */}
      <p style={{ margin: "0 0 14px", fontSize: 13, color: "#9ca3af" }}>
        {isLoading ? "Loading…" : `${products.length} product${products.length !== 1 ? "s" : ""}${catFilter !== "All" || search ? " (filtered)" : ""}`}
      </p>

      {/* ── Table ── */}
      <div style={ps.card}>
        <div style={{ overflowX: "auto" }}>
          <table style={ps.table}>
            <thead>
              <tr>
                {["Image", "Name", "Category", "Price", "Stock", "Status", "Actions"].map((h) => (
                  <th key={h} style={ps.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 6 }, (_, i) => (
                    <tr key={i}>
                      <td style={ps.td}><div style={{ width: 52, height: 52, background: "#e5e7eb", borderRadius: 8, animation: "prw-pulse 1.4s ease-in-out infinite" }} /></td>
                      {Array.from({ length: 5 }, (_, j) => <td key={j} style={ps.td}><Skeleton h={16} /></td>)}
                      <td style={ps.td}><Skeleton w={80} h={28} /></td>
                    </tr>
                  ))
                : products.length === 0
                ? (
                    <tr>
                      <td colSpan={7} style={{ padding: "60px 20px", textAlign: "center" }}>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, color: "#9ca3af" }}>
                          <ImageIcon size={40} strokeWidth={1.2} />
                          <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>No products found</p>
                          <p style={{ margin: 0, fontSize: 13 }}>
                            {search || catFilter !== "All" ? "Try clearing your filters." : "Click \"Add New Product\" to get started."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )
                : products.map((p, i) => (
                    <tr key={p._id} style={{ background: i % 2 === 0 ? "#fff" : "#f8fafc", transition: "background .15s" }}>
                      {/* Image */}
                      <td style={ps.td}>
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt={p.name} style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 8, border: "1.5px solid #e5e7eb" }} />
                          : <div style={{ width: 52, height: 52, background: "#f1f5f9", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #e5e7eb" }}><ImageIcon size={18} color="#cbd5e1" /></div>
                        }
                      </td>

                      {/* Name */}
                      <td style={ps.td}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ fontWeight: 700, fontSize: 14, color: "#1A2A4A" }}>{p.name}</span>
                          {p.featured && <FeaturedBadge />}
                        </div>
                      </td>

                      {/* Category */}
                      <td style={ps.td}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#6b7280", background: "#f3f4f6", padding: "3px 10px", borderRadius: 6 }}>{p.category}</span>
                      </td>

                      {/* Price */}
                      <td style={ps.td}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                          <span style={{ fontWeight: 700, fontSize: 14, color: "#1565C0" }}>{fmt(p.price)}</span>
                          {p.discountPrice ? <span style={{ fontSize: 12, color: "#9ca3af", textDecoration: "line-through" }}>{fmt(p.discountPrice)}</span> : null}
                        </div>
                      </td>

                      {/* Stock */}
                      <td style={ps.td}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: p.stock === 0 ? "#ef4444" : p.stock < 10 ? "#f59e0b" : "#374151" }}>
                          {p.stock}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={ps.td}><StatusBadge active={p.isActive} /></td>

                      {/* Actions */}
                      <td style={ps.td}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            title="Edit"
                            onClick={() => { setSelected(p); setModal("edit"); }}
                            style={ps.actionBtn}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => setDelTarget(p)}
                            style={{ ...ps.actionBtn, color: "#ef4444", background: "#fef2f2", borderColor: "#fecaca" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modals ── */}
      {(modal === "add" || modal === "edit") && (
        <ProductModal
          product={modal === "edit" ? selected : null}
          onClose={() => { setModal(null); setSelected(null); }}
          token={token}
        />
      )}

      {delTarget && (
        <DeleteDialog
          product={delTarget}
          onClose={() => setDelTarget(null)}
          onConfirm={handleDelete}
          deleting={deleting}
        />
      )}
    </AdminLayout>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const ps: Record<string, React.CSSProperties> = {
  toolbar:     { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 16 },
  searchWrap:  { position: "relative", flex: 1, minWidth: 200 },
  searchInput: { width: "100%", paddingLeft: 36, paddingRight: 12, height: 40, border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fff", boxSizing: "border-box" },
  catSelect:   { appearance: "none", paddingLeft: 14, paddingRight: 34, height: 40, border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fff", cursor: "pointer", minWidth: 160 },
  addBtn:      { display: "flex", alignItems: "center", gap: 7, padding: "0 18px", height: 40, background: "#1565C0", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" },
  card:        { background: "#fff", borderRadius: 14, border: "1.5px solid #e5e7eb", overflow: "hidden" },
  table:       { width: "100%", borderCollapse: "collapse", minWidth: 700 },
  th:          { padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.5px", background: "#f8fafc", borderBottom: "2px solid #e5e7eb", whiteSpace: "nowrap" },
  td:          { padding: "12px 16px", fontSize: 14, color: "#374151", verticalAlign: "middle", borderBottom: "1px solid #f1f5f9" },
  actionBtn:   { width: 32, height: 32, borderRadius: 8, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#374151", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "all .15s" },
};

const ms: Record<string, React.CSSProperties> = {
  overlay:   { position: "fixed", inset: 0, background: "rgba(15,23,42,.55)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(2px)" },
  modal:     { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 680, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 60px rgba(0,0,0,.2)", animation: "prw-slide-in .22s ease" },
  header:    { padding: "20px 28px 16px", borderBottom: "1.5px solid #e5e7eb", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 },
  title:     { margin: 0, fontFamily: "'Playfair Display',serif", fontSize: 20, fontWeight: 700, color: "#1A2A4A" },
  closeBtn:  { background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: 4, display: "flex" },
  body:      { padding: "20px 28px", overflowY: "auto", flex: 1 },
  footer:    { padding: "16px 28px", borderTop: "1.5px solid #e5e7eb", display: "flex", gap: 10, justifyContent: "flex-end", flexShrink: 0 },
  grid2:     { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 20px" },
  field:     { display: "flex", flexDirection: "column", gap: 6 },
  label:     { fontSize: 13, fontWeight: 600, color: "#374151" },
  input:     { padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", width: "100%", boxSizing: "border-box" },
  inputErr:  { borderColor: "#f87171" },
  errText:   { fontSize: 12, color: "#ef4444", marginTop: 2 },
  select:    { padding: "9px 32px 9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", appearance: "none", width: "100%", background: "#fff", cursor: "pointer" },
  textarea:  { padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, outline: "none", fontFamily: "inherit", resize: "vertical", minHeight: 80, width: "100%", boxSizing: "border-box" },
  cancelBtn: { padding: "9px 20px", background: "#f1f5f9", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#374151", fontFamily: "inherit" },
  saveBtn:   { padding: "9px 22px", background: "#1565C0", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: "pointer", color: "#fff", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 },
};
