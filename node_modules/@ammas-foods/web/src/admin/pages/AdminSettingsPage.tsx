
import { useEffect, useState } from "react";
import {
  Store,
  Phone,
  Tag,
  Truck,
  Crown,
  Save,
  Settings,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { apiRequest } from "../../services/api";
import "../styles/admin-settings.css";

interface ShopSettings {
  shopName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  upiMobileNumber: string;
  address: string;
  minimumOrderAmount: number;
  bulkDiscountEnabled: boolean;
  bulkDiscountThreshold: number;
  bulkDiscountPercentage: number;
  royalProgramEnabled: boolean;
  royalCustomerLimit: number;
  royalDiscountMinimum: number;
  royalDiscountMaximum: number;
  localDeliveryCities: string[];
  localMinimumWeightGrams: number;
  customerPaysLocalDelivery: boolean;
  confirmCourierCharges: boolean;
  shopIsOpen: boolean;
  weekendSpecialsEnabled: boolean;
}


const defaultSettings: ShopSettings = {
  shopName: "Amma's Foods and Pickles",
  email: "",
  phone: "",
  whatsappNumber: "919440743111",
  upiMobileNumber: "",
  address: "",
  minimumOrderAmount: 500,
  bulkDiscountEnabled: true,
  bulkDiscountThreshold: 600,
  bulkDiscountPercentage: 15,
  royalProgramEnabled: true,
  royalCustomerLimit: 50,
  royalDiscountMinimum: 5,
  royalDiscountMaximum: 10,
  localDeliveryCities: ["Hyderabad", "Secunderabad"],
  localMinimumWeightGrams: 500,
  customerPaysLocalDelivery: true,
  confirmCourierCharges: true,
  shopIsOpen: true,
  weekendSpecialsEnabled: true,
};

export default function AdminSettingsPage() {
  const [settings, setSettings] =
    useState<ShopSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!token) {
        setError("Please log in with an administrator account.");
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest<{ settings: ShopSettings }>("/admin/settings");

        setSettings({
          ...defaultSettings,
          ...data.settings,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load settings"
        );
      } finally {
        setLoading(false);
      }
    };

    void fetchSettings();
  }, [token]);

  const updateField = <K extends keyof ShopSettings>(
    field: K,
    value: ShopSettings[K]
  ) => {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));
    setSuccess("");
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      setError("Administrator authentication is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await apiRequest<{ settings: ShopSettings }>("/admin/settings", {
        method: "PUT",
        body: settings,
      });

      setSettings({
        ...defaultSettings,
        ...data.settings,
      });

      setSuccess("Shop settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save settings"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-content admin-settings-page">
        <p>Loading shop settings...</p>
      </div>
    );
  }

  return (
    <div className="admin-content admin-settings-page">
      <div className="admin-settings-heading">
        <div>
          <span className="admin-eyebrow">BUSINESS CONFIGURATION</span>
          <h1>Shop Settings</h1>
          <p>Manage your shop information, offers and delivery policies.</p>
        </div>
        <Settings size={28} />
      </div>

      {error && <div className="settings-message error">{error}</div>}
      {success && <div className="settings-message success">{success}</div>}

      <form onSubmit={handleSave}>
        {/* SHOP INFORMATION */}
        <section className="admin-settings-card">
          <div className="settings-section-heading">
            <Store size={21} />
            <div>
              <h2>Shop Information</h2>
              <p>Business contact and identity details.</p>
            </div>
          </div>

          <div className="settings-form-grid">
            <label>
              Shop Name
              <input
                required
                value={settings.shopName}
                onChange={(e) => updateField("shopName", e.target.value)}
              />
            </label>

            <label>
              Business Email
              <input
                type="email"
                value={settings.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </label>

            <label>
              Contact Number
              <input
                value={settings.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
            </label>

            <label>
              WhatsApp Number
              <input
                required
                value={settings.whatsappNumber}
                onChange={(e) =>
                  updateField("whatsappNumber", e.target.value)
                }
                placeholder="919440743111"
              />
              <small>Include country code without spaces or + sign.</small>
            </label>

            <label>
              UPI Mobile Number
              <input
                inputMode="numeric"
                pattern="(91)?[6-9][0-9]{9}"
                value={settings.upiMobileNumber}
                onChange={(e) => updateField("upiMobileNumber", e.target.value)}
                placeholder="Registered UPI mobile number"
              />
              <small>Used only in admin-generated payment instructions; never shown on public pages.</small>
            </label>

            <label className="settings-full-width">
              Shop Address
              <textarea
                value={settings.address}
                onChange={(e) => updateField("address", e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* ORDER SETTINGS */}
        <section className="admin-settings-card">
          <div className="settings-section-heading">
            <Tag size={21} />
            <div>
              <h2>Order & Discount Settings</h2>
              <p>Configure minimum orders and automatic discounts.</p>
            </div>
          </div>

          <div className="settings-form-grid">
            <label>
              Minimum Order Amount (₹)
              <input
                type="number"
                min="0"
                value={settings.minimumOrderAmount}
                onChange={(e) =>
                  updateField("minimumOrderAmount", Number(e.target.value))
                }
              />
            </label>

            <label>
              Bulk Discount Threshold (₹)
              <input
                type="number"
                min="0"
                value={settings.bulkDiscountThreshold}
                onChange={(e) =>
                  updateField("bulkDiscountThreshold", Number(e.target.value))
                }
              />
            </label>

            <label>
              Bulk Discount Percentage (%)
              <input
                type="number"
                min="0"
                max="100"
                value={settings.bulkDiscountPercentage}
                onChange={(e) =>
                  updateField(
                    "bulkDiscountPercentage",
                    Number(e.target.value)
                  )
                }
              />
            </label>

            <div className="settings-toggle-row">
              <div>
                <strong>Automatic Bulk Discount</strong>
                <small>Apply discount when subtotal exceeds threshold.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.bulkDiscountEnabled}
                onChange={(e) =>
                  updateField("bulkDiscountEnabled", e.target.checked)
                }
              />
            </div>
          </div>

          <div className="settings-information">
            Current rule: {settings.bulkDiscountPercentage}% discount on
            orders above ₹{settings.bulkDiscountThreshold}. Delivery charges
            are excluded.
          </div>
        </section>

        {/* ROYAL CUSTOMER */}
        <section className="admin-settings-card">
          <div className="settings-section-heading">
            <Crown size={21} />
            <div>
              <h2>Royal Customer Programme</h2>
              <p>Configure your first-customer loyalty programme.</p>
            </div>
          </div>

          <div className="settings-toggle-row settings-main-toggle">
            <div>
              <strong>Enable Royal Customer Programme</strong>
              <small>Allow eligible customers to receive loyalty discounts.</small>
            </div>
            <input
              type="checkbox"
              checked={settings.royalProgramEnabled}
              onChange={(e) =>
                updateField("royalProgramEnabled", e.target.checked)
              }
            />
          </div>

          <div className="settings-form-grid">
            <label>
              Customer Limit
              <input
                type="number"
                min="1"
                value={settings.royalCustomerLimit}
                onChange={(e) =>
                  updateField("royalCustomerLimit", Number(e.target.value))
                }
              />
            </label>

            <label>
              Minimum Discount (%)
              <input
                type="number"
                min="0"
                max="100"
                value={settings.royalDiscountMinimum}
                onChange={(e) =>
                  updateField(
                    "royalDiscountMinimum",
                    Number(e.target.value)
                  )
                }
              />
            </label>

            <label>
              Maximum Discount (%)
              <input
                type="number"
                min="0"
                max="100"
                value={settings.royalDiscountMaximum}
                onChange={(e) =>
                  updateField(
                    "royalDiscountMaximum",
                    Number(e.target.value)
                  )
                }
              />
            </label>
          </div>
        </section>

        {/* DELIVERY */}
        <section className="admin-settings-card">
          <div className="settings-section-heading">
            <Truck size={21} />
            <div>
              <h2>Delivery Settings</h2>
              <p>Configure local delivery and outside-city courier rules.</p>
            </div>
          </div>

          <label className="settings-full-width">
            Local Delivery Cities
            <input
              value={settings.localDeliveryCities.join(", ")}
              onChange={(e) =>
                updateField(
                  "localDeliveryCities",
                  e.target.value.split(",").map((city) => city.trim()).filter(Boolean)
                )
              }
              placeholder="Hyderabad, Secunderabad"
            />
            <small>Separate city names with commas.</small>
          </label>

          <div className="settings-form-grid">
            <label>
              Local Minimum Weight (grams)
              <input
                type="number"
                min="1"
                value={settings.localMinimumWeightGrams}
                onChange={(e) =>
                  updateField(
                    "localMinimumWeightGrams",
                    Number(e.target.value)
                  )
                }
              />
            </label>

            <div className="settings-readonly-field">
              <span>Local Delivery Method</span>
              <strong>Rapido</strong>
            </div>

            <div className="settings-readonly-field">
              <span>Outside-City Delivery</span>
              <strong>Courier</strong>
            </div>

            <div className="settings-toggle-row">
              <div>
                <strong>Customer Pays Rapido Charges</strong>
                <small>Local delivery charges are paid by the customer.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.customerPaysLocalDelivery}
                onChange={(e) =>
                  updateField("customerPaysLocalDelivery", e.target.checked)
                }
              />
            </div>

            <div className="settings-toggle-row">
              <div>
                <strong>Confirm Courier Charges</strong>
                <small>Confirm courier charges separately with customers.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.confirmCourierCharges}
                onChange={(e) =>
                  updateField("confirmCourierCharges", e.target.checked)
                }
              />
            </div>
          </div>
        </section>

        {/* BUSINESS AVAILABILITY */}
        <section className="admin-settings-card">
          <div className="settings-section-heading">
            <Phone size={21} />
            <div>
              <h2>Business Availability</h2>
              <p>Control whether customers can place new requests.</p>
            </div>
          </div>

          <div className="settings-toggle-list">
            <div className="settings-toggle-row">
              <div>
                <strong>Shop Open</strong>
                <small>Controls the shop's general availability.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.shopIsOpen}
                onChange={(e) => updateField("shopIsOpen", e.target.checked)}
              />
            </div>

            <div className="settings-toggle-row">
              <div>
                <strong>Weekend Specials Enabled</strong>
                <small>Allow customers to request special food items.</small>
              </div>
              <input
                type="checkbox"
                checked={settings.weekendSpecialsEnabled}
                onChange={(e) =>
                  updateField("weekendSpecialsEnabled", e.target.checked)
                }
              />
            </div>
          </div>
        </section>

        <div className="admin-settings-save">
          <button
            type="submit"
            className="admin-primary-button"
            disabled={saving}
          >
            <Save size={17} />
            {saving ? "Saving Settings..." : "Save All Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
