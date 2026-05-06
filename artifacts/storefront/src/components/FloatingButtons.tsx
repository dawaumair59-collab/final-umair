import { useState } from "react";

const PHONE    = "919876543210";
const WA_TEXT  = encodeURIComponent("Hi, I need help with Prince Rainwear");
const WA_URL   = `https://wa.me/${PHONE}?text=${WA_TEXT}`;
const CALL_URL = `tel:+${PHONE}`;

// ─── WhatsApp SVG ─────────────────────────────────────────────────────────────

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="#fff" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.01 1.18 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FloatingButtons() {
  const [waHover,   setWaHover]   = useState(false);
  const [callHover, setCallHover] = useState(false);

  return (
    <>
      <style>{`
        @keyframes prw-fab-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(37,211,102,.45); }
          60%       { box-shadow: 0 0 0 10px rgba(37,211,102,0); }
        }
        @keyframes prw-fab-pulse-blue {
          0%, 100% { box-shadow: 0 0 0 0 rgba(21,101,192,.4); }
          60%       { box-shadow: 0 0 0 10px rgba(21,101,192,0); }
        }
        .prw-fab-wa   { animation: prw-fab-pulse      2.4s ease-in-out infinite; }
        .prw-fab-call { animation: prw-fab-pulse-blue 2.4s ease-in-out infinite .6s; }
        .prw-fab-tooltip {
          position: absolute; right: calc(100% + 12px); top: 50%;
          transform: translateY(-50%);
          background: rgba(15,23,42,.85); color: #fff;
          padding: 5px 11px; border-radius: 7px;
          font-size: 12px; font-weight: 600; white-space: nowrap;
          pointer-events: none; font-family: 'DM Sans', sans-serif;
        }
        .prw-fab-tooltip::after {
          content: "";
          position: absolute; left: 100%; top: 50%;
          transform: translateY(-50%);
          border: 5px solid transparent;
          border-left-color: rgba(15,23,42,.85);
        }
      `}</style>

      <div style={s.wrap}>
        {/* ── Call button ── */}
        <div style={{ position: "relative" }}>
          {callHover && <div className="prw-fab-tooltip">Call Us</div>}
          <a
            href={CALL_URL}
            className="prw-fab-call"
            onMouseEnter={() => setCallHover(true)}
            onMouseLeave={() => setCallHover(false)}
            style={{
              ...s.fab,
              background: "#1565C0",
              transform: callHover ? "scale(1.1)" : "scale(1)",
            }}
            aria-label="Call us"
          >
            <PhoneIcon />
          </a>
        </div>

        {/* ── WhatsApp button ── */}
        <div style={{ position: "relative" }}>
          {waHover && <div className="prw-fab-tooltip">Chat on WhatsApp</div>}
          <a
            href={WA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="prw-fab-wa"
            onMouseEnter={() => setWaHover(true)}
            onMouseLeave={() => setWaHover(false)}
            style={{
              ...s.fab,
              background: "#25D366",
              transform: waHover ? "scale(1.1)" : "scale(1)",
            }}
            aria-label="Chat on WhatsApp"
          >
            <WhatsAppIcon />
          </a>
        </div>
      </div>
    </>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: {
    position:       "fixed",
    bottom:         24,
    right:          24,
    display:        "flex",
    flexDirection:  "column",
    gap:            12,
    zIndex:         9999,
    alignItems:     "center",
  },
  fab: {
    width:          54,
    height:         54,
    borderRadius:   "50%",
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    cursor:         "pointer",
    textDecoration: "none",
    transition:     "transform .2s ease, box-shadow .2s ease",
    flexShrink:     0,
  },
};
