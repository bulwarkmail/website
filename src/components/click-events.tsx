"use client";

import { useEffect } from "react";
import { linkEvent, track } from "@/lib/click-events";

/**
 * Counts clicks on the links lib/click-events.ts knows. One listener for the
 * whole page, so a new link to the demo is counted without marking it up.
 * Umami's own data-umami-event attributes would hold a link back until the
 * event is sent and turn the site's page changes into full reloads.
 */
export function ClickEvents() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // auxclick also fires for the right button, which opens a menu.
      if (event.button > 1 || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const found = linkEvent(link.href, window.location.href);
      if (found?.name === "open-github" && link.dataset.star !== undefined) found.data = { to: "star" };
      track(found);
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("auxclick", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("auxclick", onClick, true);
    };
  }, []);
  return null;
}
