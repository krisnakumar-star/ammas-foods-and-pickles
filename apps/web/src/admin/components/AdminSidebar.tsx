
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  UtensilsCrossed,
  ShoppingCart,
  Crown,
  Settings,
  Store,
  ArrowLeft,
  ClipboardList,
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "Products", path: "/admin/products", icon: Package },
  { label: "Special Foods", path: "/admin/foods", icon: UtensilsCrossed },
  { label: "Orders", path: "/admin/orders", icon: ShoppingCart },
  { label: "Food Requests", path: "/admin/special-food-requests", icon: ClipboardList },
  { label: "Royal Customers", path: "/admin/customers", icon: Crown },
  { label: "Settings", path: "/admin/settings", icon: Settings },
];

export default function AdminSidebar() {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <div className="admin-brand-icon">
          <Store size={21} />
        </div>
        <div>
          <strong>Amma's</strong>
          <span>ADMIN PORTAL</span>
        </div>
      </div>

      <div className="admin-menu-label">WORKSPACE</div>

      <nav className="admin-navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `admin-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="admin-sidebar-bottom">
        <NavLink to="/" className="admin-back-link">
          <ArrowLeft size={17} />
          View Website
        </NavLink>
        <p>Amma's Foods & Pickles</p>
      </div>
    </aside>
  );
}
