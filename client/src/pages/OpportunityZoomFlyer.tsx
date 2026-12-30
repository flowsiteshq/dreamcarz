import { ArrowUpRight, CalendarDays, Clock3, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  DREAMCARZ_ZOOM_MEETING_URL,
  DREAMCARZ_ZOOM_SHORT_PATH,
} from "@shared/zoomOpportunity";
import "./partnership.css";

export default function OpportunityZoomFlyer() {
  return (
    <main className="dc-site dp-flyer">
      <article>
        <header>
          <a href="/" aria-label="DreamCarz home" className="dp-logo">
            <img src="/manus-storage/logo-dark-mark-crop_f052e278.png" alt="" />
            DreamCarz
          </a>
          <p className="dc-eyebrow">Opportunity call</p>
        </header>
        <section className="dp-paths">
          <p className="dc-eyebrow">Tonight · Live on Zoom</p>
          <h1 className="dc-title">
            Your next move <em>starts here.</em>
          </h1>
          <img
            src="/drives/midnight-fleet.webp"
            alt="Three white vehicles beneath golden New Year’s fireworks over the city skyline"
          />
        </section>
        <section className="dp-schedule">
          <div>
            <CalendarDays aria-hidden />
            <span>Tonight</span>
          </div>
          <div>
            <Clock3 aria-hidden />
            <span>7:00 PM ET</span>
          </div>
        </section>
        <section className="dp-join">
          <div>
            <h2 className="dp-heading">Join the conversation</h2>
            <p>
              Scan the code or follow the link to join the DreamCarz opportunity
              call on Zoom.
            </p>
            <a href={DREAMCARZ_ZOOM_MEETING_URL} className="dc-btn">
              Join the Zoom call <ArrowUpRight size={17} />
            </a>
            <a href={DREAMCARZ_ZOOM_SHORT_PATH} className="dp-link">
              dreamcarz.io{DREAMCARZ_ZOOM_SHORT_PATH}
            </a>
          </div>
          <figure>
            <QRCodeSVG
              value={DREAMCARZ_ZOOM_MEETING_URL}
              size={168}
              level="M"
              marginSize={4}
              title="QR code for the DreamCarz Zoom opportunity call"
            />
            <figcaption>
              <QrCode size={14} /> Scan to join
            </figcaption>
          </figure>
        </section>
      </article>
    </main>
  );
}
