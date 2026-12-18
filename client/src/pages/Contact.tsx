import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import "./contact.css";

const hours = [
  { day: "Monday – Friday", time: "9:00 am – 6:00 pm" },
  { day: "Saturday", time: "9:00 am – 3:00 pm" },
  { day: "Sunday", time: "Closed" },
];
const emptyForm = { name: "", email: "", phone: "", message: "" };

export default function Contact() {
  const [form, setForm] = useState(emptyForm);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const sendContact = trpc.supportRequests.contact.useMutation();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sendContact.isPending) return;
    setError("");
    try {
      const result = await sendContact.mutateAsync(form);
      setReference(result.reference);
      setForm(emptyForm);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your message. Please try again."
      );
    }
  };

  return (
    <div className="dc-site">
      <Navigation />
      <main>
        <section className="dc-help-scene">
          <div className="dc-wrap dc-help-layout">
            <div className="dc-help-intro">
              <h1 className="dc-title">
                Get in <em>touch.</em>
              </h1>
              <p>
                Ask our team about a vehicle, your account, or how rent to own
                works.
              </p>
              <a className="dc-help-link" href="tel:+13017722500">
                <span>
                  <Phone size={18} />
                </span>{" "}
                (301) 772-2500
              </a>
              <a className="dc-help-link" href="mailto:info@dreamcarz.com">
                <span>
                  <Mail size={18} />
                </span>{" "}
                info@dreamcarz.com
              </a>
              <img
                className="dc-help-lineup"
                src="/drives/holiday-collection.webp"
                width="1942"
                height="809"
                alt=""
              />
            </div>
            <div className="dc-help-card">
              {reference ? (
                <div className="dc-help-thanks" role="status">
                  <Check size={38} />
                  <h2>Message sent</h2>
                  <p>
                    We received your message. Your reference number is{" "}
                    <strong>{reference}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReference("")}
                    className="dc-btn dc-outline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="dc-help-fields">
                  <div>
                    <h2>Send a message</h2>
                    <p>We’ll reply by email within one business day.</p>
                  </div>
                  <label>
                    Full name
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      autoComplete="name"
                      name="name"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                  </label>
                  <div className="dc-help-pair">
                    <label>
                      Email address
                      <input
                        required
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                        name="email"
                        value={form.email}
                        onChange={e =>
                          setForm({ ...form, email: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Phone <span>(optional)</span>
                      <input
                        type="tel"
                        autoComplete="tel"
                        maxLength={35}
                        name="phone"
                        value={form.phone}
                        onChange={e =>
                          setForm({ ...form, phone: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Message
                    <textarea
                      required
                      name="message"
                      rows={4}
                      minLength={10}
                      maxLength={3000}
                      value={form.message}
                      onChange={e =>
                        setForm({ ...form, message: e.target.value })
                      }
                      placeholder="How can we help?"
                      aria-describedby="dc-help-privacy"
                    />
                  </label>
                  {error && (
                    <p role="alert" className="dc-help-error">
                      {error}
                    </p>
                  )}
                  <p className="dc-help-note" id="dc-help-privacy">
                    Please leave out payment information, driver’s license
                    details, and passwords.
                  </p>
                  <button
                    type="submit"
                    disabled={sendContact.isPending}
                    className="dc-btn"
                  >
                    {sendContact.isPending ? "Sending…" : "Send message"}{" "}
                    <ArrowRight size={18} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
        <section className="dc-wrap dc-help-office">
          <div>
            <h2>
              <MapPin size={21} /> Visit us in Lanham
            </h2>
            <p>4500 Forbes Blvd, Lanham, MD 20706</p>
            <div>
              <Link className="dc-btn dc-dark" href="/appointments">
                Book a visit <ArrowRight size={16} />
              </Link>
              <a
                href="https://maps.google.com/?q=4500+Forbes+Blvd+Lanham+MD+20706"
                target="_blank"
                rel="noopener noreferrer"
              >
                Get directions <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <div>
            <h2>
              <Clock3 size={21} /> Office hours
            </h2>
            <dl>
              {hours.map(({ day, time }) => (
                <div key={day}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
