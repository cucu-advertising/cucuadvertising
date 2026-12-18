import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { SiteFooter } from "../components/SiteFooter";
import { CurveRise, Lines, Reveal, Roll } from "../motion/primitives";
import { finePointer, reducedMotion } from "../motion/core";
import useSeo from "../hooks/useSeo";
import { SEO } from "../constants/seo";
import { CONTACT_FAQS, contactFaqSchema } from "../constants/contactFaqs";
import "../components/website/website-home.css";
import "./inner-pages.css";
import "./contact.css";
import { EnquiryForm, EMAIL } from "../components/EnquiryForm";

const socials = [
  ["Instagram", "https://www.instagram.com/cucuadvertising/"],
  ["LinkedIn", "https://www.linkedin.com/company/cucuadvertsing/"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61551579710039"],
];

/* The email address notices the cursor: letters near it lift and light up,
   the same idea as the footer headline. Mouse only, and off when motion is reduced. */
const NoticingEmail = () => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;
    const letters = [...el.querySelectorAll(".ct-ch")];
    let frame = 0;
    let point = null;
    const paint = () => {
      frame = 0;
      letters.forEach((ch) => {
        if (!point) return ch.style.setProperty("--p", "0");
        const r = ch.getBoundingClientRect();
        const d = Math.hypot(point.x - (r.left + r.width / 2), point.y - (r.top + r.height / 2));
        ch.style.setProperty("--p", Math.max(0, 1 - d / (r.height * 1.7)).toFixed(3));
      });
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const move = (e) => { point = { x: e.clientX, y: e.clientY }; queue(); };
    const leave = () => { point = null; queue(); };
    const zone = el.closest(".ct-mail") || el;
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    return () => {
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <a className="ct-email" href={`mailto:${EMAIL}`} ref={ref} aria-label={`Email ${EMAIL}`}>
      <span aria-hidden="true">
        {EMAIL.split("").map((c, i) => <span className="ct-ch" key={i}>{c}</span>)}
      </span>
    </a>
  );
};

const CopyEmail = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };
  return (
    <button type="button" className="pill ct-copy" onClick={copy}>
      <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
    </button>
  );
};

/* Questions people ask before getting in touch. Each opens in place. */
const Faqs = () => (
  <section className="ct-faq" aria-labelledby="ct-faq-title">
    <div className="ct-faq-head">
      <Reveal as="span" className="eyebrow">FAQs</Reveal>
      <Lines as="h2" id="ct-faq-title">
        <>Questions,</>
        <span className="dim">answered.</span>
      </Lines>
    </div>
    <Reveal className="ct-faq-list" delay={120}>
      {CONTACT_FAQS.map(({ q, a }, i) => (
        <details className="ct-faq-item" key={q}>
          <summary>
            <span className="ct-faq-num">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="ct-faq-q">{q}</h3>
            <span className="ct-faq-icon" aria-hidden="true" />
          </summary>
          <p className="ct-faq-a">{a}</p>
        </details>
      ))}
    </Reveal>
  </section>
);

export const ContactPage = () => {
  useSeo({ ...SEO.contact, jsonLd: contactFaqSchema });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="cucu-site pg ct">
        {/* Hero */}
        <section className="pg-hero ct-hero" aria-label="Contact CUCU Advertising">
          <div className="pg-hero-top">
            <Reveal as="span" className="eyebrow" after="intro" delay={80}>Contact</Reveal>
            <Reveal as="span" className="ct-hero-logo" after="intro" delay={140}>
              <img src="/media/cucu-logo-horizontal.webp" alt="CUCU Advertising" width="645" height="240" />
            </Reveal>
          </div>
          <Lines as="h1" after="intro" delay={120}>
            <span className="dim">Good things start</span>
            <>with a <em>hello.</em></>
          </Lines>
          <div className="pg-hero-bottom">
            <Reveal as="p" className="pg-hero-sub" after="intro" delay={480}>
              Have a brand to build, an idea to explore, or something ambitious in mind? We’d love to hear about it.
            </Reveal>
          </div>
        </section>

        {/* The form — written as a sentence */}
        <section className="ct-talk" aria-labelledby="ct-talk-title">
          <div className="ct-talk-head">
            <Reveal as="span" className="eyebrow">Start the conversation</Reveal>
            <Lines as="h2" id="ct-talk-title">
              <>Fill in</>
              <span className="dim">the blanks.</span>
            </Lines>
          </div>
          <Reveal className="ct-talk-body" delay={120}>
            <EnquiryForm source="contact-page" />
          </Reveal>
        </section>

        <Faqs />

        {/* Email — the black chapter */}
        <section className="ct-mail">
          <CurveRise color="#151715" />
          <Reveal as="span" className="eyebrow">Or simply write to us</Reveal>
          <Reveal delay={100}><NoticingEmail /></Reveal>
          <div className="ct-mail-bottom">
            <Reveal delay={180}><CopyEmail /></Reveal>
            <Reveal as="ul" className="ct-socials" delay={240}>
              {socials.map(([name, url]) => (
                <li key={name}><a href={url} target="_blank" rel="noopener noreferrer"><Roll>{name}</Roll></a></li>
              ))}
            </Reveal>
          </div>
        </section>
      </div>
      <SiteFooter />
    </motion.div>
  );
};
