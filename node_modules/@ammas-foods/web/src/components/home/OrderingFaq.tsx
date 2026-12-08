import { useEffect, useState } from "react";
import { apiRequest } from "../../services/api";

type PublicRules = { minimumOrderAmount: number; bulkDiscountEnabled: boolean; bulkDiscountThreshold: number; bulkDiscountPercentage: number; localDeliveryCities: string[]; customerPaysLocalDelivery: boolean; confirmCourierCharges: boolean };
export default function OrderingFaq() {
  const [rules, setRules] = useState<PublicRules | null>(null);
  useEffect(() => { apiRequest<{ settings: PublicRules }>("/shop/settings").then(({ settings }) => setRules(settings)).catch(() => undefined); }, []);
  return <section className="mx-auto max-w-5xl px-5 py-14" aria-labelledby="ordering-faq"><h2 id="ordering-faq" className="font-serif text-3xl">Ordering questions</h2><div className="mt-5 divide-y divide-stone-200">{[
    ["Which pickle varieties can I order?", "Browse the live pickle catalogue for current varieties, pack sizes and prices."],
    ["What is the minimum pickle order?", rules ? `The current minimum is ₹${rules.minimumOrderAmount}. The shop's current settings are reflected in checkout.` : "The minimum order is shown and checked at checkout."],
    ["Are bulk discounts available?", rules?.bulkDiscountEnabled ? `The current shop setting offers ${rules.bulkDiscountPercentage}% off when the qualifying subtotal is above ₹${rules.bulkDiscountThreshold}; checkout applies the current rule.` : "Ask the shop about current bulk pricing through the enquiry page."],
    ["How are delivery charges confirmed?", `For local delivery (${rules?.localDeliveryCities?.join(" and ") || "the service area confirmed by the shop"}), delivery details are confirmed with your order${rules?.customerPaysLocalDelivery === false ? "" : " and the customer pays the delivery charge"}. Courier charges outside the local area are confirmed separately.`],
    ["How do I request special foods?", "Special food requests generally need at least two days' advance notice. The shop reviews each request and confirms availability and final pricing. Weekend items depend on the live menu."],
    ["How do I contact the shop?", "Use the enquiry form to start a WhatsApp message. Availability, delivery and payment are confirmed by the shop."],
  ].map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer font-semibold">{question}</summary><p className="mt-2 max-w-3xl text-sm leading-6 text-stone-600">{answer}</p></details>)}</div></section>;
}
