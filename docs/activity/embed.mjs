export function connectToHome(onMotionPreference) {
  if (
    window.parent === window ||
    !new URLSearchParams(location.search).has("embed")
  )
    return;
  document.documentElement.classList.add("embedded");
  for (const link of document.querySelectorAll('a[href^="https://"]')) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  const allowed = new Set([
    location.origin,
    "https://eknoorwadhwa.com",
    "https://www.eknoorwadhwa.com",
  ]);
  let host;
  function reportHeight() {
    if (host)
      parent.postMessage(
        {
          type: "record-height",
          height: Math.ceil(document.body.getBoundingClientRect().height),
        },
        host,
      );
  }
  window.addEventListener("message", (event) => {
    if (
      event.source !== parent ||
      !allowed.has(event.origin) ||
      event.data?.type !== "record-preferences"
    )
      return;
    host = event.origin;
    onMotionPreference(event.data.reduce === true);
    reportHeight();
  });
  new ResizeObserver(reportHeight).observe(document.body);
  if (document.referrer) {
    const origin = new URL(document.referrer).origin;
    if (allowed.has(origin))
      parent.postMessage({ type: "record-ready" }, origin);
  }
}
