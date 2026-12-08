
import { Bell, Search } from "lucide-react";

export default function AdminHeader() {
  return (
    <header className="admin-header">
      <div className="admin-header-title">
        <span>BUSINESS MANAGEMENT</span>
        <h2>Admin Dashboard</h2>
      </div>

      <div className="admin-header-actions">
        <label className="admin-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search dashboard..."
            aria-label="Search dashboard"
          />
        </label>

        <button
          type="button"
          className="admin-notification"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={19} />
        </button>

        <div className="admin-avatar" title="Administrator">
          A
        </div>
      </div>
    </header>
  );
}
