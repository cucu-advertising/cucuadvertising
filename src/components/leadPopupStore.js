/* Remembers, in this browser only, when the lead pop-up may show again.
   - Closed without sending: not again for 3 days.
   - An enquiry sent (from the pop-up or the Contact page): not for 180 days.
   - Never more than once per visit.
   If the browser blocks storage, the pop-up simply shows at most once per page load. */
const KEY = "cucu-lead-popup";
const DAY = 24 * 60 * 60 * 1000;

const later = (days) => {
  try { localStorage.setItem(KEY, String(Date.now() + days * DAY)); } catch { /* storage blocked */ }
  try { sessionStorage.setItem(KEY, "shown"); } catch { /* storage blocked */ }
};

export const leadPopupAllowed = () => {
  try { if (sessionStorage.getItem(KEY)) return false; } catch { /* storage blocked */ }
  try { return (Number(localStorage.getItem(KEY)) || 0) < Date.now(); } catch { return true; }
};
export const markLeadPopupShown = () => {
  try { sessionStorage.setItem(KEY, "shown"); } catch { /* storage blocked */ }
};
export const snoozeLeadPopup = () => later(3);
export const rememberLeadSent = () => later(180);
