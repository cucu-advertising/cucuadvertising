import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EnquiryForm } from "./EnquiryForm";
import "./website/website-home.css";
import "../pages/inner-pages.css";
import "../pages/contact.css";
import "./lead-popup.css";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* The lead pop-up: the same form as the Contact page, in a dialog.
   - Esc or the close button closes it. A click outside closes it only while
     nothing has been typed, so a half-written enquiry is never lost by accident.
   - Keyboard focus stays inside while it is open and returns afterwards.
   - The page behind does not scroll; the dialog scrolls on its own.
   - Once sent, the visitor goes to /contact/thankyou like the Contact page. */
export default function LeadPopup({ onClose, onSent }) {
  const panel = useRef(null);
  const typed = useRef(false);
  const [closing, setClosing] = useState(false);

  const close = useCallback(() => {
    setClosing(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(onClose, still ? 0 : 260);
  }, [onClose]);

  useEffect(() => {
    const before = document.activeElement;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    window.lenis?.stop();
    panel.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
      else if (!panel.current.contains(at)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      window.lenis?.start();
      if (before && typeof before.focus === "function" && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [close]);

  return createPortal(
    <div className={"lp" + (closing ? " is-closing" : "")}>
      <div className="lp-backdrop" aria-hidden="true" onClick={() => { if (!typed.current) close(); }} />
      <div className="lp-panel cucu-site pg ct" role="dialog" aria-modal="true" aria-labelledby="lp-title" aria-describedby="lp-sub" tabIndex={-1} ref={panel}>
        <button type="button" className="lp-close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <div className="lp-scroll" data-lenis-prevent onInput={() => { typed.current = true; }}>
          <div className="lp-head">
            <span className="eyebrow">Let’s Connect</span>
            <h2 id="lp-title">Got a project in mind?</h2>
            <p id="lp-sub" className="lp-sub">Fill in the blanks and our team will get in touch.</p>
          </div>
          <EnquiryForm source="popup" onSent={onSent} />
        </div>
      </div>
    </div>,
    document.body
  );
}
