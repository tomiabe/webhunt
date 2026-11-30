import Lenis from "lenis";
import { animate } from "motion";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
window.webhuntScroll = new Lenis({ autoRaf: true, anchors: { offset: -92 }, prevent: (node) => node.tagName === "DIALOG" });
for (const [eventName, scale] of [["pointerover", 1.04], ["pointerout", 1]]) {
  document.addEventListener(eventName, (event) => {
    const card = event.target.closest?.(".card");
    if (!card || card.contains(event.relatedTarget) || reduced.matches || event.pointerType === "touch") return;
    const image = card.querySelector(".card-media img");
    if (image) animate(image, { scale }, { type: "spring", stiffness: 260, damping: 30 });
  });
}
