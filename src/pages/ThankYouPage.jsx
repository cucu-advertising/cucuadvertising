import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Link, Navigate, useLocation } from "react-router-dom";
import { SiteFooter } from "../components/SiteFooter";
import { Magnetic, Reveal, Roll } from "../motion/primitives";
import useSeo from "../hooks/useSeo";
import "../components/website/website-home.css";
import "./inner-pages.css";
import "./contact.css";

/* /contact/thankyou — where the Contact page goes once our server confirms the
   enquiry was sent. It has its own address so the enquiry can be counted as a
   conversion in Google Analytics and Tag Manager.

   The page is only shown after a real send: the Contact page passes the
   sender's first name and email along when it navigates here. Opening
   /contact/thankyou directly, without having sent anything, goes back to /contact,
   so a success message is never shown for an enquiry that was not sent. */
export const ThankYouPage = () => {
  const { state } = useLocation();
  const card = useRef(null);
  const sent = Boolean(state && state.sent);

  useSeo({ title: "Thank You | CUCU Advertising", path: "/contact/thankyou" });

  // A confirmation page is not something to show in search results.
  useEffect(() => {
    const meta = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, follow" });
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (sent) card.current?.focus();
  }, [sent]);

  if (!sent) return <Navigate to="/contact" replace />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="cucu-site pg ct">
        <section className="ct-thanks" aria-label="Enquiry sent">
          <div className="ct-done" role="status" tabIndex={-1} ref={card}>
            <span className="ct-done-tick" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <h1>Hello received{state.name ? `, ${state.name}` : ""}.</h1>
            <p>Your enquiry has been sent to our team.{state.email ? <> We’ll reply to <strong>{state.email}</strong>.</> : " We’ll reply soon."}</p>
            <div className="ct-thanks-actions">
              <Magnetic>
                <Link to="/" className="pill dark"><Roll>Back to Home</Roll></Link>
              </Magnetic>
              <Link to="/contact" className="text-link">Send another enquiry</Link>
            </div>
          </div>
          <Reveal as="p" className="ct-thanks-more" delay={200}>
            While you wait, take a look at <Link to="/portfolio">our work</Link> or read <Link to="/blogs">our blogs</Link>.
          </Reveal>
        </section>
      </div>
      <SiteFooter />
    </motion.div>
  );
};
