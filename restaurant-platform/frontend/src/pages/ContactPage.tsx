import { FormEvent, useState } from "react";
import emailjs from "@emailjs/browser";
import { Alert } from "../components/Shared";
import { ContactQueryType } from "../types";

const QUERY_LABELS: Record<ContactQueryType, string> = {
  general: "General inquiry",
  reservation: "Table reservation",
  catering: "Catering request",
  feedback: "Feedback",
  order_issue: "Order issue",
};

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [queryType, setQueryType] = useState<ContactQueryType>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  const restaurantName = import.meta.env.VITE_RESTAURANT_NAME ?? "Savor & Co";
  const restaurantEmail = import.meta.env.VITE_RESTAURANT_EMAIL ?? "hello@savorco.example";
  const restaurantPhone = import.meta.env.VITE_RESTAURANT_PHONE ?? "(555) 123-4567";

  const emailJsReady = Boolean(serviceId && templateId && publicKey);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!emailJsReady) {
      setError("EmailJS is not configured. Add VITE_EMAILJS_* variables to frontend/.env");
      return;
    }

    setLoading(true);
    try {
      const queryLabel = QUERY_LABELS[queryType];
      const fullSubject = subject.trim() || `${queryLabel} from ${name}`;

      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: name,
          from_email: email,
          reply_to: email,
          phone,
          query_type: queryType,
          query_label: queryLabel,
          subject: fullSubject,
          message,
          to_name: restaurantName,
          to_email: restaurantEmail,
          restaurant_name: restaurantName,
          restaurant_phone: restaurantPhone,
          submitted_at: new Date().toLocaleString(),
        },
        { publicKey }
      );

      setSuccess("Message sent! We'll get back to you soon.");
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
      setQueryType("general");
    } catch (err) {
      console.error(err);
      setError("Failed to send message. Check EmailJS configuration and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contact-page">
      <div className="page-header">
        <div>
          <h2>Send Us a Message</h2>
          <p className="muted">
            Questions about reservations, catering, or an order? Choose a topic and we'll route your message accordingly.
          </p>
        </div>
      </div>

      <div className="contact-layout">
        <aside className="card contact-info">
          <h3>Visit Us</h3>
          <p><strong>{restaurantName}</strong></p>
          <p>123 Main Street, Downtown</p>
          <p>{restaurantPhone}</p>
          <p>{restaurantEmail}</p>
          <hr />
          <h4>Hours</h4>
          <p>Mon–Thu: 11am – 10pm</p>
          <p>Fri–Sat: 11am – 11pm</p>
          <p>Sun: 10am – 9pm</p>
        </aside>

        <form className="card contact-form" onSubmit={handleSubmit}>
          {!emailJsReady && (
            <Alert type="info">
              Configure EmailJS in <code>frontend/.env</code> with{" "}
              <code>VITE_EMAILJS_SERVICE_ID</code>, <code>VITE_EMAILJS_TEMPLATE_ID</code>, and{" "}
              <code>VITE_EMAILJS_PUBLIC_KEY</code>.
            </Alert>
          )}
          {error && <Alert type="error">{error}</Alert>}
          {success && <Alert type="success">{success}</Alert>}

          <label>
            Your name *
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>

          <label>
            Email *
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>

          <label>
            Phone
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>

          <label>
            What is this about? *
            <select
              className="input"
              value={queryType}
              onChange={(e) => setQueryType(e.target.value as ContactQueryType)}
            >
              {Object.entries(QUERY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label>
            Subject
            <input
              className="input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={`e.g. ${QUERY_LABELS[queryType]}`}
            />
          </label>

          <label>
            Message *
            <textarea
              className="input"
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              placeholder="Tell us how we can help..."
            />
          </label>

          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
