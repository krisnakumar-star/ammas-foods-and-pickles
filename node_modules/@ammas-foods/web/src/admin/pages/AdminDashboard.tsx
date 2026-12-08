import { useEffect, useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  ArrowUpRight,
  Clock3,
  ClipboardList,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../services/api";

type DashboardOrder = {
  orderNumber: string;
  totalAmount: number;
  createdAt: string;
  status: string;
};

type DashboardStats = {
  revenue: number;
  orders: number;
  products: number;
  customers: number;
  latestOrder: DashboardOrder | null;
};
type DeliveryNotice = { _id: string; orderNumber: string; customerName: string; customerPhone: string; totalAmount: number; deliveryConfirmation?: { requestedAt?: string } };

const quickActions = [
  { title: "Manage Products", description: "Update pickle names, images and prices.", icon: Package, path: "/admin/products" },
  { title: "Special Food Availability", description: "Manage weekend food offerings.", icon: ClipboardList, path: "/admin/foods" },
  { title: "View Orders", description: "Review and manage customer requests.", icon: ShoppingBag, path: "/admin/orders" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deliveryNotices, setDeliveryNotices] = useState<DeliveryNotice[]>([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [productResult, customerResult, firstOrders, notices] = await Promise.all([
          apiRequest<{ products: unknown[] }>("/admin/products"),
          apiRequest<{ pagination?: { total: number } }>("/admin/customers?page=1&limit=1"),
          apiRequest<{ orders: DashboardOrder[]; pagination?: { totalOrders: number; totalOrderValue: number } }>("/admin/orders?page=1&limit=1&includeSummary=true"),
          apiRequest<{ orders: DeliveryNotice[] }>("/admin/orders/delivery-confirmations"),
        ]);
        setDeliveryNotices(notices.orders || []);
        setStats({
          revenue: firstOrders.pagination?.totalOrderValue ?? 0,
          orders: firstOrders.pagination?.totalOrders ?? 0,
          products: productResult.products.length,
          customers: customerResult.pagination?.total ?? 0,
          latestOrder: firstOrders.orders[0] ?? null,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    void loadDashboard();
  }, []);

  const statCards = [
    { title: "Order Value", value: stats ? `${String.fromCharCode(8377)}${stats.revenue.toLocaleString("en-IN")}` : "...", description: "Totals across recorded orders", icon: IndianRupee },
    { title: "Total Orders", value: stats ? String(stats.orders) : "...", description: "Customer orders", icon: ShoppingBag },
    { title: "Products", value: stats ? String(stats.products) : "...", description: "Catalogue items", icon: Package },
    { title: "Customers", value: stats ? String(stats.customers) : "...", description: "Registered accounts", icon: Users },
  ];

  return (
    <div className="admin-content">
      <div className="admin-welcome">
        <div>
          <span className="admin-eyebrow">BUSINESS OVERVIEW</span>
          <h1>Welcome back!</h1>
          <p>Manage your products, customer requests and business operations from one place.</p>
        </div>
        <div className="admin-date"><Clock3 size={16} /><span>Business control centre</span></div>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading dashboard data...</p>}

      <section className="admin-stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return <article className="admin-stat-card" key={stat.title}>
            <div className="admin-stat-top"><span>{stat.title}</span><div className="admin-stat-icon"><Icon size={19} /></div></div>
            <h2>{stat.value}</h2><p>{stat.description}</p>
          </article>;
        })}
      </section>

      <section className="admin-section">
        <div className="admin-section-heading"><div><h2>Delivery confirmation requests {deliveryNotices.length > 0 && `(${deliveryNotices.length})`}</h2><p>Customers who reported receiving their order. Review before marking delivered.</p></div></div>
        {deliveryNotices.length ? <div className="admin-quick-grid">{deliveryNotices.map((notice) => <Link className="admin-action-card" to="/admin/orders" key={notice._id}><h3>{notice.orderNumber}</h3><p>{notice.customerName} · {notice.customerPhone}</p><p>Requested {notice.deliveryConfirmation?.requestedAt ? new Date(notice.deliveryConfirmation.requestedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "recently"}</p><span>Review order <ArrowUpRight size={15} /></span></Link>)}</div> : <p>No pending delivery confirmations.</p>}
      </section>

      <section className="admin-section">
        <div className="admin-section-heading"><div><h2>Quick Actions</h2><p>Manage your daily business activities.</p></div></div>
        <div className="admin-quick-grid">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return <Link to={action.path} className="admin-action-card" key={action.title}>
              <div className="admin-action-icon"><Icon size={21} /></div>
              <h3>{action.title}</h3><p>{action.description}</p>
              <span>Open section <ArrowUpRight size={15} /></span>
            </Link>;
          })}
        </div>
      </section>

      <section className="admin-section">
        <div className="admin-section-heading"><div><h2>Recent Activity</h2><p>Latest customer order from the database.</p></div></div>
        {stats?.latestOrder ? <div className="admin-empty-state">
          <ClipboardList size={30} />
          <h3>{stats.latestOrder.orderNumber}</h3>
          <p>{stats.latestOrder.status.replaceAll("_", " ")} - {String.fromCharCode(8377)}{stats.latestOrder.totalAmount.toLocaleString("en-IN")}</p>
        </div> : !loading && !error ? <div className="admin-empty-state"><ClipboardList size={30} /><h3>No orders to display yet</h3><p>New customer orders will appear here.</p></div> : null}
      </section>
    </div>
  );
}
