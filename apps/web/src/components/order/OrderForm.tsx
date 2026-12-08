import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRight, MessageCircle } from "lucide-react";
import Container from "../ui/Container";
import { apiRequest } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import "../../styles/order.css";

const enquiryTypes = [
  "Product information",
  "Bulk orders",
  "Delivery questions",
  "Special foods",
  "Other",
];

export default function OrderForm() {
  const [searchParams] = useSearchParams();
  const customer = useAuthStore((state) => state.customer);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [name, setName] = useState(customer?.name || "");
  const [mobile, setMobile] = useState(customer?.phone || "");
  const [type, setType] = useState(() => {
    const requested = searchParams.get("type");
    return requested && enquiryTypes.includes(requested) ? requested : "Product information";
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: { whatsappNumber: string } }>("/shop/settings")
      .then((response) => setWhatsappNumber(response.settings.whatsappNumber))
      .catch(() => setError("Business WhatsApp details are unavailable right now."));
  }, []);

  useEffect(() => {
    if (customer?.name) setName(customer.name);
    if (customer?.phone) setMobile(customer.phone);
  }, [customer]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSent(false);
    if (!whatsappNumber) {
      setError("Business WhatsApp details could not be loaded. Please try again later.");
      return;
    }
    const whatsappMessage = [
      "GENERAL ENQUIRY — AMMA'S FOODS AND PICKLES",
      "",
      `Name: ${name.trim()}`,
      `Mobile: ${mobile.trim()}`,
      `Enquiry type: ${type}`,
      `Message: ${message.trim() || "Please contact me about this enquiry."}`,
      "",
      "This is an enquiry, not a confirmed order. Availability, final price, delivery and payment will be confirmed by the shop.",
    ].join("\n");
    const whatsappWindow = window.open("about:blank", "_blank");
    if (!whatsappWindow) {
      setError("WhatsApp could not be opened. Allow pop-ups and try again.");
      return;
    }
    whatsappWindow.opener = null;
    whatsappWindow.location.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
    setSent(true);
  };

  return (
    <section className="order-section" id="order">
      <Container>
        <div className="order-heading">
          <span className="order-eyebrow">WE ARE HERE TO HELP</span>
          <h1>Send a <em>general enquiry.</em></h1>
          <p>Tell us what you need. Our team will confirm availability, pricing, delivery and payment directly with you.</p>
        </div>
        <form className="general-enquiry-form" onSubmit={submit}>
          <div className="general-enquiry-grid">
            <label className="order-field">Name
              <input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="order-field">Mobile number
              <input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="10-digit mobile number" />
            </label>
            <label className="order-field">Enquiry category
              <select value={type} onChange={(event) => setType(event.target.value)}>
                {enquiryTypes.map((enquiryType) => <option key={enquiryType} value={enquiryType}>{enquiryType}</option>)}
              </select>
            </label>
            <label className="order-field general-enquiry-message">Message
              <textarea rows={5} maxLength={1500} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us what you would like to know." />
            </label>
          </div>
          {error && <p className="order-error" role="alert">{error}</p>}
          {sent && <p className="order-success" role="status">Your enquiry message is ready in WhatsApp. Press Send there to contact the shop.</p>}
          <button type="submit" className="order-submit-button"><MessageCircle size={17} /> Send enquiry on WhatsApp <ArrowRight size={16} /></button>
          <p className="general-enquiry-note">This enquiry is separate from shopping cart orders and special-food requests.</p>
        </form>
      </Container>
    </section>
  );
}
