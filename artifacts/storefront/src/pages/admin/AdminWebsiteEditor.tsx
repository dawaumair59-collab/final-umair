import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Megaphone, Image, Grid, ShoppingBag, Tag, Sparkles,
  BookOpen, Shield, MessageSquare, Search, Footprints,
  Save, ExternalLink, Plus, Trash2, Eye, EyeOff,
  ChevronUp, ChevronDown, Loader2, Check, X,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import { useAdminAuth } from "@/context/AdminAuthContext";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface HeroSlide { _id?: string; bg: string; heading: string; sub: string; cta: string; href: string; dark: boolean; image?: string; }
interface Category  { _id?: string; label: string; icon: string; slug: string; color: string; }
interface TrustBadge { _id?: string; icon: string; title: string; sub: string; }
interface Testimonial { _id?: string; name: string; city: string; rating: number; avatar: string; text: string; visible: boolean; }

interface HomepageSettings {
  announcementBar: { text: string; bgColor: string; textColor: string; visible: boolean };
  heroSlides: HeroSlide[];
  categories: Category[];
  bestSellers: { heading: string; sub: string; visible: boolean };
  offerBanner: { pill: string; title: string; sub: string; code: string; ctaText: string; ctaLink: string; visible: boolean };
  newArrivals: { heading: string; sub: string; visible: boolean };
  brandStory: { heading: string; para1: string; para2: string; since: string; stat1val: string; stat1label: string; stat2val: string; stat2label: string; stat3val: string; stat3label: string; visible: boolean };
  trustBadges: TrustBadge[];
  testimonials: Testimonial[];
  seo: { title: string; description: string; ogImage: string };
  footer: { about: string; whatsapp: string; instagram: string; facebook: string; copyright: string };
}

// ─── Section config ───────────────────────────────────────────────────────────

const SECTIONS = [
  { id: "announcement", label: "Announcement Bar", icon: Megaphone },
  { id: "hero",         label: "Hero Slides",      icon: Image },
  { id: "categories",   label: "Category Tiles",   icon: Grid },
  { id: "bestSellers",  label: "Best Sellers",      icon: ShoppingBag },
  { id: "offerBanner",  label: "Offer Banner",      icon: Tag },
  { id: "newArrivals",  label: "New Arrivals",      icon: Sparkles },
  { id: "brandStory",   label: "Brand Story",       icon: BookOpen },
  { id: "trustBadges",  label: "Trust Badges",      icon: Shield },
  { id: "testimonials", label: "Testimonials",      icon: MessageSquare },
  { id: "seo",          label: "SEO Settings",      icon: Search },
  { id: "footer",       label: "Footer",            icon: Footprints },
];

// ─── Small helpers ────────────────────────────────────────────────────────────

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#374151", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</label>
      {children}
      {hint && <p style={{ margin: "4px 0 0", fontSize: 11, color: "#9ca3af" }}>{hint}</p>}
    </div>
  );
}

const inp: React.CSSProperties = { width: "100%", padding: "9px 12px", border: "1.5px solid #e2e8f0", borderRadius: 8, fontSize: 14, fontFamily: "inherit", color: "#1A2A4A", outline: "none", boxSizing: "border-box", background: "#fff" };
const ta:  React.CSSProperties = { ...inp, minHeight: 90, resize: "vertical" as const };

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
      <div onClick={() => onChange(!value)} style={{ width: 44, height: 24, borderRadius: 12, background: value ? "#1565C0" : "#e2e8f0", position: "relative", transition: "background .2s", cursor: "pointer", flexShrink: 0 }}>
        <div style={{ position: "absolute", top: 3, left: value ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.2)" }} />
      </div>
      <span style={{ fontSize: 14, fontWeight: 500, color: "#374151" }}>{label}</span>
    </label>
  );
}

function SaveBtn({ saving, saved, onClick }: { saving: boolean; saved: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={saving}
      style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 22px", background: saved ? "#059669" : "#1565C0", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "background .2s", opacity: saving ? .8 : 1 }}
    >
      {saving ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : saved ? <Check size={15} /> : <Save size={15} />}
      {saving ? "Saving…" : saved ? "Saved!" : "Save Changes"}
    </button>
  );
}

// ─── Section Editors ─────────────────────────────────────────────────────────

function AnnouncementEditor({ data, onSave }: { data: HomepageSettings["announcementBar"]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const save = async () => { setSaving(true); await onSave({ announcementBar: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <Field label="Announcement Text"><textarea value={v.text} onChange={(e) => setV({ ...v, text: e.target.value })} style={ta} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Background Color"><input type="color" value={v.bgColor} onChange={(e) => setV({ ...v, bgColor: e.target.value })} style={{ ...inp, height: 42, padding: "4px 8px", cursor: "pointer" }} /></Field>
        <Field label="Text Color"><input type="color" value={v.textColor} onChange={(e) => setV({ ...v, textColor: e.target.value })} style={{ ...inp, height: 42, padding: "4px 8px", cursor: "pointer" }} /></Field>
      </div>
      <Field label="Visibility"><Toggle value={v.visible} onChange={(val) => setV({ ...v, visible: val })} label={v.visible ? "Visible on site" : "Hidden from site"} /></Field>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function HeroSlidesEditor({ data, onSave }: { data: HeroSlide[]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [slides, setSlides] = useState<HeroSlide[]>(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setSlides(data), [data]);

  const update = (i: number, patch: Partial<HeroSlide>) => setSlides((s) => s.map((sl, idx) => idx === i ? { ...sl, ...patch } : sl));
  const remove = (i: number) => setSlides((s) => s.filter((_, idx) => idx !== i));
  const move   = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const arr = [...slides]; [arr[i], arr[j]] = [arr[j], arr[i]]; setSlides(arr);
  };
  const add = () => setSlides((s) => [...s, { bg: "#1565C0", heading: "New Slide", sub: "Subheading", cta: "Shop Now", href: "/products", dark: false }]);
  const save = async () => { setSaving(true); await onSave({ heroSlides: slides }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      {slides.map((sl, i) => (
        <div key={i} style={{ border: "1.5px solid #e2e8f0", borderRadius: 12, marginBottom: 16, overflow: "hidden" }}>
          <div style={{ background: sl.bg, padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: sl.dark ? "#1A2A4A" : "#fff" }}>Slide {i + 1}: {sl.heading}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => move(i, -1)} disabled={i === 0} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: 6, cursor: i === 0 ? "not-allowed" : "pointer", padding: "4px 8px", color: "#fff", opacity: i === 0 ? .4 : 1 }}><ChevronUp size={14} /></button>
              <button onClick={() => move(i, 1)} disabled={i === slides.length - 1} style={{ background: "rgba(255,255,255,.2)", border: "none", borderRadius: 6, cursor: i === slides.length - 1 ? "not-allowed" : "pointer", padding: "4px 8px", color: "#fff", opacity: i === slides.length - 1 ? .4 : 1 }}><ChevronDown size={14} /></button>
              <button onClick={() => remove(i)} style={{ background: "#ef4444", border: "none", borderRadius: 6, cursor: "pointer", padding: "4px 8px", color: "#fff" }}><Trash2 size={14} /></button>
            </div>
          </div>
          <div style={{ padding: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Heading"><input value={sl.heading} onChange={(e) => update(i, { heading: e.target.value })} style={inp} /></Field>
            <Field label="Subheading"><input value={sl.sub} onChange={(e) => update(i, { sub: e.target.value })} style={inp} /></Field>
            <Field label="Button Text"><input value={sl.cta} onChange={(e) => update(i, { cta: e.target.value })} style={inp} /></Field>
            <Field label="Button Link"><input value={sl.href} onChange={(e) => update(i, { href: e.target.value })} style={inp} /></Field>
            <Field label="Background Color"><input type="color" value={sl.bg} onChange={(e) => update(i, { bg: e.target.value })} style={{ ...inp, height: 42, padding: "4px 8px", cursor: "pointer" }} /></Field>
            <Field label="Text Theme"><Toggle value={sl.dark} onChange={(val) => update(i, { dark: val })} label={sl.dark ? "Dark text (for light bg)" : "Light text (for dark bg)"} /></Field>
          </div>
        </div>
      ))}
      <button onClick={add} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", border: "2px dashed #cbd5e1", borderRadius: 8, background: "#f8fafc", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer", width: "100%", justifyContent: "center", marginBottom: 20, fontFamily: "inherit" }}>
        <Plus size={16} /> Add New Slide
      </button>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function CategoriesEditor({ data, onSave }: { data: Category[]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [cats, setCats] = useState<Category[]>(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setCats(data), [data]);

  const update = (i: number, patch: Partial<Category>) => setCats((c) => c.map((cat, idx) => idx === i ? { ...cat, ...patch } : cat));
  const save = async () => { setSaving(true); await onSave({ categories: cats }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      {cats.map((cat, i) => (
        <div key={i} style={{ border: "1.5px solid #e2e8f0", borderRadius: 10, padding: 16, marginBottom: 12, display: "grid", gridTemplateColumns: "80px 1fr 1fr 120px", gap: 12, alignItems: "end" }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: cat.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, border: "1.5px solid #e2e8f0" }}>{cat.icon}</div>
          <Field label="Label"><input value={cat.label} onChange={(e) => update(i, { label: e.target.value })} style={inp} /></Field>
          <Field label="Icon (emoji)"><input value={cat.icon} onChange={(e) => update(i, { icon: e.target.value })} style={{ ...inp, fontSize: 20 }} /></Field>
          <Field label="Tile Color"><input type="color" value={cat.color} onChange={(e) => update(i, { color: e.target.value })} style={{ ...inp, height: 42, padding: "4px 8px", cursor: "pointer" }} /></Field>
        </div>
      ))}
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function SectionHeadingEditor({ label, data, field, onSave }: { label: string; data: { heading: string; sub: string; visible: boolean }; field: string; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const save = async () => { setSaving(true); await onSave({ [field]: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <Field label="Section Heading"><input value={v.heading} onChange={(e) => setV({ ...v, heading: e.target.value })} style={inp} /></Field>
      <Field label="Subheading"><input value={v.sub} onChange={(e) => setV({ ...v, sub: e.target.value })} style={inp} /></Field>
      <Field label="Visibility"><Toggle value={v.visible} onChange={(val) => setV({ ...v, visible: val })} label={v.visible ? `${label} section is visible` : `${label} section is hidden`} /></Field>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function OfferBannerEditor({ data, onSave }: { data: HomepageSettings["offerBanner"]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const save = async () => { setSaving(true); await onSave({ offerBanner: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Badge Label (e.g. Limited Time)"><input value={v.pill} onChange={(e) => setV({ ...v, pill: e.target.value })} style={inp} /></Field>
        <Field label="Promo Code"><input value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} style={{ ...inp, fontWeight: 700 }} /></Field>
      </div>
      <Field label="Banner Heading"><input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} style={inp} /></Field>
      <Field label="Banner Subtext"><textarea value={v.sub} onChange={(e) => setV({ ...v, sub: e.target.value })} style={ta} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Field label="Button Text"><input value={v.ctaText} onChange={(e) => setV({ ...v, ctaText: e.target.value })} style={inp} /></Field>
        <Field label="Button Link"><input value={v.ctaLink} onChange={(e) => setV({ ...v, ctaLink: e.target.value })} style={inp} /></Field>
      </div>
      <Field label="Visibility"><Toggle value={v.visible} onChange={(val) => setV({ ...v, visible: val })} label={v.visible ? "Banner is visible" : "Banner is hidden"} /></Field>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function BrandStoryEditor({ data, onSave }: { data: HomepageSettings["brandStory"]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const save = async () => { setSaving(true); await onSave({ brandStory: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <Field label="Section Heading"><textarea value={v.heading} onChange={(e) => setV({ ...v, heading: e.target.value })} style={{ ...ta, minHeight: 60 }} /></Field>
      <Field label="Paragraph 1"><textarea value={v.para1} onChange={(e) => setV({ ...v, para1: e.target.value })} style={ta} /></Field>
      <Field label="Paragraph 2"><textarea value={v.para2} onChange={(e) => setV({ ...v, para2: e.target.value })} style={ta} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
        {([["stat1val", "stat1label", "Stat 1"], ["stat2val", "stat2label", "Stat 2"], ["stat3val", "stat3label", "Stat 3"]] as [keyof typeof v, keyof typeof v, string][]).map(([vk, lk, title]) => (
          <div key={title} style={{ border: "1.5px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <p style={{ margin: "0 0 8px", fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase" }}>{title}</p>
            <Field label="Value"><input value={v[vk] as string} onChange={(e) => setV({ ...v, [vk]: e.target.value })} style={{ ...inp, fontWeight: 700, fontSize: 18 }} /></Field>
            <Field label="Label"><input value={v[lk] as string} onChange={(e) => setV({ ...v, [lk]: e.target.value })} style={inp} /></Field>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <Field label="Visibility"><Toggle value={v.visible} onChange={(val) => setV({ ...v, visible: val })} label={v.visible ? "Brand story is visible" : "Brand story is hidden"} /></Field>
      </div>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function TrustBadgesEditor({ data, onSave }: { data: TrustBadge[]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [badges, setBadges] = useState<TrustBadge[]>(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setBadges(data), [data]);

  const update = (i: number, patch: Partial<TrustBadge>) => setBadges((b) => b.map((bd, idx) => idx === i ? { ...bd, ...patch } : bd));
  const remove = (i: number) => setBadges((b) => b.filter((_, idx) => idx !== i));
  const add    = () => setBadges((b) => [...b, { icon: "✨", title: "New Badge", sub: "Description" }]);
  const save   = async () => { setSaving(true); await onSave({ trustBadges: badges }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      {badges.map((b, i) => (
        <div key={i} style={{ border: "1.5px solid #e2e8f0", borderRadius: 10, padding: 14, marginBottom: 10, display: "grid", gridTemplateColumns: "70px 1fr 1fr auto", gap: 12, alignItems: "end" }}>
          <Field label="Icon"><input value={b.icon} onChange={(e) => update(i, { icon: e.target.value })} style={{ ...inp, fontSize: 22, textAlign: "center" }} /></Field>
          <Field label="Title"><input value={b.title} onChange={(e) => update(i, { title: e.target.value })} style={inp} /></Field>
          <Field label="Subtitle"><input value={b.sub} onChange={(e) => update(i, { sub: e.target.value })} style={inp} /></Field>
          <button onClick={() => remove(i)} style={{ background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: 8, cursor: "pointer", padding: "9px 12px", color: "#ef4444", display: "flex", alignItems: "center", marginBottom: 18 }}><Trash2 size={14} /></button>
        </div>
      ))}
      <button onClick={add} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", border: "2px dashed #cbd5e1", borderRadius: 8, background: "#f8fafc", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer", width: "100%", justifyContent: "center", marginBottom: 20, fontFamily: "inherit" }}>
        <Plus size={16} /> Add Badge
      </button>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function TestimonialsEditor({ data, onSave }: { data: Testimonial[]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [items, setItems] = useState<Testimonial[]>(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setItems(data), [data]);

  const update = (i: number, patch: Partial<Testimonial>) => setItems((t) => t.map((item, idx) => idx === i ? { ...item, ...patch } : item));
  const remove = (i: number) => setItems((t) => t.filter((_, idx) => idx !== i));
  const add = () => setItems((t) => [...t, { name: "", city: "", rating: 5, avatar: "??", text: "", visible: true }]);
  const save = async () => { setSaving(true); await onSave({ testimonials: items }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      {items.map((t, i) => (
        <div key={i} style={{ border: "1.5px solid #e2e8f0", borderRadius: 12, padding: 16, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1A2A4A" }}>{t.name || `Review ${i + 1}`}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => update(i, { visible: !t.visible })} style={{ background: t.visible ? "#ECFDF5" : "#fef2f2", border: `1.5px solid ${t.visible ? "#6ee7b7" : "#fecaca"}`, borderRadius: 8, cursor: "pointer", padding: "5px 10px", color: t.visible ? "#059669" : "#ef4444", display: "flex", alignItems: "center", gap: 4, fontWeight: 600, fontSize: 12, fontFamily: "inherit" }}>
                {t.visible ? <Eye size={13} /> : <EyeOff size={13} />} {t.visible ? "Visible" : "Hidden"}
              </button>
              <button onClick={() => remove(i)} style={{ background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: 8, cursor: "pointer", padding: "5px 10px", color: "#ef4444", display: "flex", alignItems: "center" }}><Trash2 size={13} /></button>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px 70px", gap: 10 }}>
            <Field label="Name"><input value={t.name} onChange={(e) => update(i, { name: e.target.value, avatar: e.target.value.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() })} style={inp} /></Field>
            <Field label="City"><input value={t.city} onChange={(e) => update(i, { city: e.target.value })} style={inp} /></Field>
            <Field label="Rating">
              <select value={t.rating} onChange={(e) => update(i, { rating: Number(e.target.value) })} style={{ ...inp, cursor: "pointer" }}>
                {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} ★</option>)}
              </select>
            </Field>
            <Field label="Avatar"><input value={t.avatar} onChange={(e) => update(i, { avatar: e.target.value })} style={inp} placeholder="PS" /></Field>
          </div>
          <Field label="Review Text"><textarea value={t.text} onChange={(e) => update(i, { text: e.target.value })} style={{ ...ta, minHeight: 70 }} /></Field>
        </div>
      ))}
      <button onClick={add} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", border: "2px dashed #cbd5e1", borderRadius: 8, background: "#f8fafc", color: "#64748b", fontWeight: 600, fontSize: 14, cursor: "pointer", width: "100%", justifyContent: "center", marginBottom: 20, fontFamily: "inherit" }}>
        <Plus size={16} /> Add Testimonial
      </button>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function SeoEditor({ data, onSave }: { data: HomepageSettings["seo"]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const charCount = v.description?.length ?? 0;
  const save = async () => { setSaving(true); await onSave({ seo: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <Field label="Meta Title" hint="Recommended: 50–60 characters"><input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} style={inp} /></Field>
      <Field label={`Meta Description (${charCount}/160)`} hint="Recommended: 120–160 characters"><textarea value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} style={ta} /></Field>
      <Field label="OG Image URL" hint="Recommended size: 1200×630px"><input value={v.ogImage ?? ""} onChange={(e) => setV({ ...v, ogImage: e.target.value })} style={inp} placeholder="https://..." /></Field>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

function FooterEditor({ data, onSave }: { data: HomepageSettings["footer"]; onSave: (d: Partial<HomepageSettings>) => Promise<void> }) {
  const [v, setV] = useState(data);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  useEffect(() => setV(data), [data]);

  const save = async () => { setSaving(true); await onSave({ footer: v }); setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div>
      <Field label="About Text"><textarea value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} style={ta} /></Field>
      <Field label="WhatsApp Number" hint="Include country code, no +. e.g. 917000000000"><input value={v.whatsapp} onChange={(e) => setV({ ...v, whatsapp: e.target.value })} style={inp} /></Field>
      <Field label="Instagram URL"><input value={v.instagram ?? ""} onChange={(e) => setV({ ...v, instagram: e.target.value })} style={inp} placeholder="https://instagram.com/..." /></Field>
      <Field label="Facebook URL"><input value={v.facebook ?? ""} onChange={(e) => setV({ ...v, facebook: e.target.value })} style={inp} placeholder="https://facebook.com/..." /></Field>
      <Field label="Copyright Text"><input value={v.copyright} onChange={(e) => setV({ ...v, copyright: e.target.value })} style={inp} /></Field>
      <SaveBtn saving={saving} saved={saved} onClick={save} />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminWebsiteEditor() {
  const { token } = useAdminAuth();
  const qc = useQueryClient();
  const [activeSection, setActiveSection] = useState("announcement");

  const { data: settings, isLoading, error } = useQuery<HomepageSettings>({
    queryKey: ["homepage-settings"],
    queryFn: () => fetch(`${API_BASE}/homepage-settings`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }).then((r) => r.json()),
    enabled: !!token,
    staleTime: 30_000,
  });

  const saveMutation = useMutation({
    mutationFn: async (patch: Partial<HomepageSettings>) => {
      const res = await fetch(`${API_BASE}/homepage-settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Save failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["homepage-settings"] }),
  });

  const handleSave = useCallback(async (patch: Partial<HomepageSettings>) => {
    await saveMutation.mutateAsync(patch);
  }, [saveMutation]);

  const activeLabel = SECTIONS.find((s) => s.id === activeSection)?.label ?? "";

  return (
    <AdminLayout title="Website Editor">
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <p style={{ margin: 0, fontSize: 13, color: "#9ca3af" }}>Edit every section of the customer-facing home page — no code required.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <a href="/" target="_blank" rel="noopener noreferrer" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 18px", background: "#f1f5f9", color: "#374151", borderRadius: 8, fontWeight: 600, fontSize: 14, textDecoration: "none", border: "1.5px solid #e2e8f0" }}>
            <ExternalLink size={14} /> Preview Home Page
          </a>
        </div>
      </div>

      {isLoading && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "80px 0", color: "#9ca3af", gap: 12 }}>
          <Loader2 size={24} style={{ animation: "spin 1s linear infinite" }} />
          <span style={{ fontSize: 15 }}>Loading website settings…</span>
        </div>
      )}

      {error && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "16px 20px", color: "#b91c1c", marginBottom: 24 }}>
          Failed to load homepage settings. Make sure the API server is running.
        </div>
      )}

      {settings && (
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 24, alignItems: "start" }}>
          {/* Left sidebar — section list */}
          <div style={{ background: "#fff", borderRadius: 12, border: "1.5px solid #e2e8f0", overflow: "hidden", position: "sticky", top: 24 }}>
            {SECTIONS.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveSection(id)}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 16px", border: "none", borderBottom: "1px solid #f1f5f9", background: active ? "#EFF6FF" : "transparent", color: active ? "#1565C0" : "#374151", fontWeight: active ? 700 : 500, fontSize: 13, cursor: "pointer", textAlign: "left", fontFamily: "inherit", transition: "background .15s" }}
                >
                  <Icon size={16} style={{ flexShrink: 0, color: active ? "#1565C0" : "#9ca3af" }} />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Right — editor panel */}
          <div style={{ background: "#fff", borderRadius: 12, border: "1.5px solid #e2e8f0", padding: 28 }}>
            <h2 style={{ margin: "0 0 24px", fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: "#1A2A4A", paddingBottom: 16, borderBottom: "1.5px solid #f1f5f9" }}>
              {activeLabel}
            </h2>

            {activeSection === "announcement" && <AnnouncementEditor data={settings.announcementBar} onSave={handleSave} />}
            {activeSection === "hero"         && <HeroSlidesEditor   data={settings.heroSlides}      onSave={handleSave} />}
            {activeSection === "categories"   && <CategoriesEditor   data={settings.categories}      onSave={handleSave} />}
            {activeSection === "bestSellers"  && <SectionHeadingEditor label="Best Sellers" data={settings.bestSellers} field="bestSellers" onSave={handleSave} />}
            {activeSection === "offerBanner"  && <OfferBannerEditor   data={settings.offerBanner}     onSave={handleSave} />}
            {activeSection === "newArrivals"  && <SectionHeadingEditor label="New Arrivals" data={settings.newArrivals} field="newArrivals" onSave={handleSave} />}
            {activeSection === "brandStory"   && <BrandStoryEditor    data={settings.brandStory}      onSave={handleSave} />}
            {activeSection === "trustBadges"  && <TrustBadgesEditor   data={settings.trustBadges}     onSave={handleSave} />}
            {activeSection === "testimonials" && <TestimonialsEditor  data={settings.testimonials}    onSave={handleSave} />}
            {activeSection === "seo"          && <SeoEditor           data={settings.seo}             onSave={handleSave} />}
            {activeSection === "footer"       && <FooterEditor        data={settings.footer}          onSave={handleSave} />}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
