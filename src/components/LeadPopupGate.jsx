import React, { Suspense, lazy, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { onIntroDone } from "../motion/core";
import { leadPopupAllowed } from "./leadPopupStore";

/* Decides when the lead pop-up opens. It stays small: the pop-up itself (form,
   styles) is only downloaded when it is about to open.
   It opens 5 seconds after the site loads, and again 5 seconds after every
   refresh. Closed, it stays closed while the visitor moves around the site,
   until the next load. It never opens on the Contact pages (they already have
   the form) or on Careers (people there are applying for a job, not hiring
   us); if the time comes while someone is on one of those, it waits until they
   move to another page. */
const loadPopup = () => import("./LeadPopup");
const LeadPopup = lazy(loadPopup);
const DELAY_MS = 5000;
const quietPage = (path) => path.startsWith("/contact") || path.startsWith("/careers");

export const LeadPopupGate = () => {
  const { pathname } = useLocation();
  const [due, setDue] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!leadPopupAllowed()) return undefined;
    let timer = 0, early = 0;
    const stop = onIntroDone(() => {
      // The 5 seconds count from when the page started opening, not from when
      // the site's code finished starting up.
      const wait = Math.max(0, DELAY_MS - performance.now());
      timer = window.setTimeout(() => setDue(true), wait);
      // Fetch the pop-up a little ahead, so it opens right on time.
      early = window.setTimeout(() => { loadPopup().catch(() => {}); }, Math.max(0, wait - 2500));
    });
    return () => { stop(); window.clearTimeout(timer); window.clearTimeout(early); };
  }, []);

  useEffect(() => {
    if (!due || quietPage(pathname)) return;
    setDue(false);
    if (!leadPopupAllowed()) return; // an enquiry was sent meanwhile
    setOpen(true);
  }, [due, pathname]);

  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <LeadPopup
        onClose={() => setOpen(false)}
        onSent={() => setOpen(false)}
      />
    </Suspense>
  );
};
