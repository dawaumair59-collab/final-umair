import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { AdminAuthProvider, useAdminAuth } from "@/context/AdminAuthContext";
import { InfluencerAuthProvider, useInfluencerAuth } from "@/context/InfluencerAuthContext";
import FloatingButtons from "@/components/FloatingButtons";
import BottomNav from "@/components/BottomNav";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import ProductList from "@/pages/ProductList";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import OrderConfirmation from "@/pages/OrderConfirmation";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminWebsiteEditor from "@/pages/admin/AdminWebsiteEditor";
import {
  AdminCustomers,
  AdminInfluencers, AdminInquiries, AdminSettings,
} from "@/pages/admin/AdminStubs";
import InfluencerLogin from "@/pages/influencer/InfluencerLogin";
import InfluencerDashboard from "@/pages/influencer/InfluencerDashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60 * 1000, retry: 1 },
  },
});

// ── Simple redirect helper ──────────────────────────────────────────────────

function Redirect({ to }: { to: string }) {
  const [, navigate] = useLocation();
  useEffect(() => { navigate(to); }, [to, navigate]);
  return null;
}

// ── Admin route guard ───────────────────────────────────────────────────────

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { admin, isLoading } = useAdminAuth();
  const [location]           = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#1A2A4A" }}>
        <div style={{ color: "#A8D8EA", fontSize: 15, fontFamily: "'DM Sans', sans-serif" }}>Loading…</div>
      </div>
    );
  }

  if (!admin) return <Redirect to={`/admin/login?from=${encodeURIComponent(location)}`} />;
  return <>{children}</>;
}

// ── Influencer route guard ──────────────────────────────────────────────────

function RequireInfluencer({ children }: { children: React.ReactNode }) {
  const { influencer, isLoading } = useInfluencerAuth();
  const [location]                = useLocation();

  if (isLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: "#1A2A4A" }}>
        <div style={{ color: "#A8D8EA", fontSize: 15, fontFamily: "'DM Sans', sans-serif" }}>Loading…</div>
      </div>
    );
  }

  if (!influencer) return <Redirect to={`/influencer/login?from=${encodeURIComponent(location)}`} />;
  return <>{children}</>;
}

// ── Floating buttons (hidden on admin / influencer pages) ─────────────────────

function ConditionalFloatingButtons() {
  const [location] = useLocation();
  if (location.startsWith("/admin") || location.startsWith("/influencer")) return null;
  return <FloatingButtons />;
}

function ConditionalBottomNav() {
  const [location] = useLocation();
  if (location.startsWith("/admin") || location.startsWith("/influencer")) return null;
  return <BottomNav />;
}

// ── Router ──────────────────────────────────────────────────────────────────

function Router() {
  return (
    <>
    <ConditionalFloatingButtons />
    <ConditionalBottomNav />
    <Switch>
      {/* ── Storefront ── */}
      <Route path="/"                            component={Home} />
      <Route path="/products"                    component={ProductList} />
      <Route path="/products/:slug"              component={ProductDetail} />
      <Route path="/cart"                        component={Cart} />
      <Route path="/checkout"                    component={Checkout} />
      <Route path="/order-confirmation/:orderId" component={OrderConfirmation} />

      {/* ── Admin public ── */}
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin">
        {() => <Redirect to="/admin/dashboard" />}
      </Route>

      {/* ── Admin protected ── */}
      <Route path="/admin/dashboard">
        {() => <RequireAdmin><AdminDashboard /></RequireAdmin>}
      </Route>
      <Route path="/admin/products">
        {() => <RequireAdmin><AdminProducts /></RequireAdmin>}
      </Route>
      <Route path="/admin/orders">
        {() => <RequireAdmin><AdminOrders /></RequireAdmin>}
      </Route>
      <Route path="/admin/customers">
        {() => <RequireAdmin><AdminCustomers /></RequireAdmin>}
      </Route>
      <Route path="/admin/influencers">
        {() => <RequireAdmin><AdminInfluencers /></RequireAdmin>}
      </Route>
      <Route path="/admin/inquiries">
        {() => <RequireAdmin><AdminInquiries /></RequireAdmin>}
      </Route>
      <Route path="/admin/website-editor">
        {() => <RequireAdmin><AdminWebsiteEditor /></RequireAdmin>}
      </Route>
      <Route path="/admin/settings">
        {() => <RequireAdmin><AdminSettings /></RequireAdmin>}
      </Route>

      {/* ── Influencer public ── */}
      <Route path="/influencer/login" component={InfluencerLogin} />
      <Route path="/influencer">
        {() => <Redirect to="/influencer/dashboard" />}
      </Route>

      {/* ── Influencer protected ── */}
      <Route path="/influencer/dashboard">
        {() => <RequireInfluencer><InfluencerDashboard /></RequireInfluencer>}
      </Route>
      <Route path="/influencer/links">
        {() => <RequireInfluencer><InfluencerDashboard /></RequireInfluencer>}
      </Route>
      <Route path="/influencer/performance">
        {() => <RequireInfluencer><InfluencerDashboard /></RequireInfluencer>}
      </Route>
      <Route path="/influencer/promo">
        {() => <RequireInfluencer><InfluencerDashboard /></RequireInfluencer>}
      </Route>
      <Route path="/influencer/messages">
        {() => <RequireInfluencer><InfluencerDashboard /></RequireInfluencer>}
      </Route>

      <Route component={NotFound} />
    </Switch>
    </>
  );
}

// ── Root ────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AdminAuthProvider>
            <InfluencerAuthProvider>
              <WishlistProvider>
                <CartProvider>
                  <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                    <Router />
                  </WouterRouter>
                  <Toaster />
                </CartProvider>
              </WishlistProvider>
            </InfluencerAuthProvider>
          </AdminAuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
