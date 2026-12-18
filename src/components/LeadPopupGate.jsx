import React, { Suspense, lazy, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { onIntroDone } from "../motion/core";
import { leadPopupAllowed, markLeadPopupShown, snoozeLeadPopup } from "./leadPopupStore";

/* Decides when the lead pop-up opens. It stays small: the pop-up itself (form,
   styles) is only downloaded when it is about to open.
   It opens once, 15 seconds into a visit, but never on the Contact pages (they
   already have the form) or on Careers (people there are applying for a job,
   not hiring us). If the time comes while someone is on one of those pages, it
   waits until they move to another page. */
const LeadPopup = lazy(() => import("./LeadPopup"));
const DELAY_MS = 15000;
const quietPage = (path) => path.startsWith("/contact") || path.startsWith("/careers");

export const LeadPopupGate = () => {
  const { pathname } = useLocation();
  const [due, setDue] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!leadPopupAllowed()) return undefined;
    let timer = 0;
    const stop = onIntroDone(() => { timer = window.setTimeout(() => setDue(true), DELAY_MS); });
    return () => { stop(); window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    if (!due || quietPage(pathname)) return;
    setDue(false);
    if (!leadPopupAllowed()) return; // an enquiry was sent meanwhile
    markLeadPopupShown();
    setOpen(true);
  }, [due, pathname]);

  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <LeadPopup
        onClose={() => { snoozeLeadPopup(); setOpen(false); }}
        onSent={() => setOpen(false)}
      />
    </Suspense>
  );
};
