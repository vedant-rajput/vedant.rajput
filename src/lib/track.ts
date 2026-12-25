import { track } from "@vercel/analytics";

/*
  Four questions worth answering before redesigning anything else: do people
  finish the pipeline, open the résumé, copy the email, open the code? Event
  properties never include anything a visitor typed.
*/
export type EventName = "pipeline_completed" | "resume_opened" | "email_copied" | "repo_clicked" | "ask_searched";

const sent = new Set<string>();

export function trackEvent(name: EventName, props?: Record<string, string | number | boolean>, once = false) {
  if (once) {
    if (sent.has(name)) return;
    sent.add(name);
  }
  try {
    track(name, props);
  } catch {
    // Analytics must never break the page.
  }
}

/** One listener for every résumé and repository link on the page. */
export function initLinkTracking() {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute("href") ?? "";
    if (href.endsWith(".pdf")) {
      const from = a.closest(".nav") ? "nav" : a.closest("section, footer")?.id || "page";
      trackEvent("resume_opened", { from });
    }
    else if (href.includes("github.com/vedant-rajput/")) {
      trackEvent("repo_clicked", { repo: href.split("/").filter(Boolean).pop() ?? "profile" });
    }
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
