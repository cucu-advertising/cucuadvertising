/* The lead pop-up opens on every page load (a refresh included). The one
   thing remembered, in this browser only, is that someone has just sent an
   enquiry (from the pop-up or the Contact page): they are not asked again for
   30 days. If the browser blocks storage, the pop-up simply keeps showing. */
const KEY = "cucu-lead-sent";
const DAY = 24 * 60 * 60 * 1000;

export const leadPopupAllowed = () => {
  try { return (Number(localStorage.getItem(KEY)) || 0) < Date.now(); } catch { return true; }
};
export const rememberLeadSent = () => {
  try { localStorage.setItem(KEY, String(Date.now() + 30 * DAY)); } catch { /* storage blocked */ }
};
