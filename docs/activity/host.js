// Keep the record in the page's normal scroll flow, including its expanded date list.
(() => {
  const frame = document.querySelector("iframe[data-contribution-record]");
  if (!frame) return;
  const origin = new URL(frame.src).origin;
  function sendPreferences() {
    const page = document.documentElement;
    const reduce =
      page.classList.contains("motion-off") || page.dataset.motion === "off";
    frame.contentWindow.postMessage(
      { type: "record-preferences", reduce },
      origin,
    );
  }
  window.addEventListener("message", (event) => {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    const { type, height } = event.data || {};
    if (type === "record-ready") sendPreferences();
    if (
      type === "record-height" &&
      Number.isInteger(height) &&
      height > 0 &&
      height < 5000
    ) {
      frame.style.height = height + "px";
    }
  });
  frame.addEventListener("load", sendPreferences);
  new MutationObserver(sendPreferences).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-motion"],
  });
  sendPreferences();
})();
