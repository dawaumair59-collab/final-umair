import { Link, useLocation } from "wouter";
import { Home, Search, ShoppingBag, Heart, User } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

const TABS = [
  { label: "Home",     icon: Home,        href: "/"         },
  { label: "Search",   icon: Search,      href: "/products" },
  { label: "Bag",      icon: ShoppingBag, href: "/cart"     },
  { label: "Wishlist", icon: Heart,       href: "/products" },
  { label: "Profile",  icon: User,        href: "/"         },
];

export default function BottomNav() {
  const [location]           = useLocation();
  const { itemCount }        = useCart();
  const { count: wishCount } = useWishlist();

  const badgeFor = (label: string) => {
    if (label === "Bag"      && itemCount  > 0) return itemCount;
    if (label === "Wishlist" && wishCount  > 0) return wishCount;
    return null;
  };

  const isActive = (label: string, href: string) => {
    if (label === "Home")    return location === "/";
    if (label === "Search")  return location.startsWith("/products") && !location.startsWith("/cart");
    if (label === "Bag")     return location === "/cart";
    if (label === "Wishlist")return false;
    return location === href;
  };

  return (
    <>
      <style>{`
        .prw-bottom-nav {
          display: none;
        }
        @media (max-width: 767px) {
          .prw-bottom-nav {
            display: flex;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 500;
            background: #fff;
            border-top: 1px solid #e5e7eb;
            padding: 6px 0 env(safe-area-inset-bottom, 6px);
            box-shadow: 0 -2px 12px rgba(0,0,0,.08);
          }
          .prw-bnav-tab {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 3px;
            padding: 4px 0;
            text-decoration: none;
            color: #9ca3af;
            font-family: 'DM Sans', sans-serif;
            font-size: 10px;
            font-weight: 500;
            transition: color .15s;
            position: relative;
          }
          .prw-bnav-tab.active {
            color: #1565C0;
            font-weight: 700;
          }
          .prw-bnav-badge {
            position: absolute;
            top: 0;
            left: calc(50% + 8px);
            background: #1565C0;
            color: #fff;
            font-size: 9px;
            font-weight: 800;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>

      <nav className="prw-bottom-nav">
        {TABS.map(({ label, icon: Icon, href }) => {
          const active = isActive(label, href);
          const badge  = badgeFor(label);
          return (
            <Link key={label} href={href} className={`prw-bnav-tab${active ? " active" : ""}`}>
              <div style={{ position: "relative" }}>
                <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                {badge != null && <span className="prw-bnav-badge">{badge > 9 ? "9+" : badge}</span>}
              </div>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
