// One handler for every "back to top" control on the site, so a component that
// wants one only has to render it: `<a href="#top" data-back-to-top>`.
//
// The anchor is the fix and this handler only upgrades it. `#top` names no
// element, and the HTML spec makes that the top of the document, so the browser
// performs the jump on its own: from the first paint, before this module runs
// (Cloudflare Rocket Loader holds every script on this site back until the load
// event, and a long page can be read long before that), and even if it never
// runs at all. A control wired to a listener alone does none of that: its click
// went nowhere until the bundle arrived, which is how the button came to look
// dead.
//
// With JS the jump is taken over instead, so the fragment stays out of the URL,
// where it would also leave a history entry to click Back out of. Delegating
// from `document`, which the client router never swaps out, means a page change
// needs no re-init and a new control needs no wiring.

document.addEventListener(
  "click",
  (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>("[data-back-to-top]");
    if (!control) return;

    event.preventDefault();
    // The window, not the control's own scroller: `html` is the scroller here
    // (Layout.astro gives it `overflow-y: scroll`) and the window scroll is what
    // picks up its `scroll-behavior`, so the jump stays smooth where that is on.
    window.scrollTo(0, 0);

    // A control inside a popover, as the TOC one is below the side panel's
    // breakpoint, would otherwise stay open over the top of the page.
    const popover = control.closest<HTMLElement>("[popover]");
    if (popover?.hidePopover && popover.matches(":popover-open")) {
      popover.hidePopover();
    }
  },
  // Capture, so this runs ahead of the client router's own listener on
  // `document`, which navigates any same-origin anchor the browser has not been
  // stopped on.
  true
);
