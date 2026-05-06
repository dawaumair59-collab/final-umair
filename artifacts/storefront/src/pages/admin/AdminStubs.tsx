import AdminLayout from "./AdminLayout";
import { Package, ShoppingCart, Users, Star, MessageSquare, Settings } from "lucide-react";

function Stub({ title, icon, desc }: { title: string; icon: React.ReactNode; desc: string }) {
  return (
    <AdminLayout title={title}>
      <div style={s.wrap}>
        <div style={s.iconCircle}>{icon}</div>
        <h2 style={s.title}>{title}</h2>
        <p style={s.desc}>{desc}</p>
        <div style={s.badge}>Coming Soon</div>
      </div>
    </AdminLayout>
  );
}

export function AdminProducts() {
  return <Stub title="Products" icon={<Package size={32} color="#1565C0" />} desc="Manage your rainwear product catalogue — add, edit, and remove items." />;
}
export function AdminOrders() {
  return <Stub title="Orders" icon={<ShoppingCart size={32} color="#059669" />} desc="View and manage all customer orders, update statuses and process refunds." />;
}
export function AdminCustomers() {
  return <Stub title="Customers" icon={<Users size={32} color="#7c3aed" />} desc="Browse your customer list, view order history and account details." />;
}
export function AdminInfluencers() {
  return <Stub title="Influencers" icon={<Star size={32} color="#d97706" />} desc="Manage influencer accounts, promo codes, commissions and stats." />;
}
export function AdminInquiries() {
  return <Stub title="Inquiries" icon={<MessageSquare size={32} color="#be185d" />} desc="Respond to customer support messages and product inquiries." />;
}
export function AdminSettings() {
  return <Stub title="Settings" icon={<Settings size={32} color="#0891b2" />} desc="Configure store settings, payment options and email notifications." />;
}

const s: Record<string, React.CSSProperties> = {
  wrap:       { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh", textAlign: "center", gap: 16 },
  iconCircle: { width: 80, height: 80, borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #e2e8f0" },
  title:      { fontFamily: "'Playfair Display',serif", fontSize: 26, fontWeight: 700, margin: 0, color: "#1A2A4A" },
  desc:       { fontSize: 15, color: "#6b7280", maxWidth: 420, margin: 0, lineHeight: 1.6 },
  badge:      { padding: "6px 18px", background: "#EFF6FF", color: "#1565C0", borderRadius: 20, fontSize: 13, fontWeight: 700, border: "1.5px solid #bfdbfe" },
};
