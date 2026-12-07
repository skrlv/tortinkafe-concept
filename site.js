const notes = Array.from(document.querySelectorAll(".note"));
const layers = Array.from(document.querySelectorAll(".taste-layer"));
const indexLinks = Array.from(document.querySelectorAll(".taste-index a"));
const hero = document.querySelector(".hero-img");
const heroWindow = document.querySelector(".cover-window");
const mobile = matchMedia("(max-width:700px)");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
const photos = Array.from(document.querySelectorAll(".note-img, .process-art"));
let frame = 0;
let selected = -1;

function showTaste(next) {
  if (selected === next) return;
  selected = next;
  notes.forEach((note, index) => {
    const active = next === index;
    note.classList.toggle("is-current", active);
    layers[index].classList.toggle("current", active);
    if (active) indexLinks[index].setAttribute("aria-current", "true");
    else indexLinks[index].removeAttribute("aria-current");
  });
}
function paint() {
  frame = 0;
  const height = window.innerHeight;
  const noMotion = reduced.matches;
  if (!mobile.matches) {
    let next = 0;
    const anchor = height * 0.5;
    for (let n = 0; n < notes.length; n++) {
      if (notes[n].getBoundingClientRect().top < anchor) next = n;
    }
    showTaste(next);
  }
  const box = heroWindow.getBoundingClientRect();
  if (!noMotion && box.bottom > 0 && box.top < height) {
    const distance = Math.max(
      0,
      Math.min(1, -box.top / Math.max(box.height, 1)),
    );
    hero.style.transform =
      "scale(" +
      (1.035 + distance * 0.065) +
      ") translateY(" +
      distance * 1.7 +
      "%)";
  } else if (noMotion) hero.style.removeProperty("transform");
  for (const item of photos) {
    if (item.classList.contains("note-img") && !mobile.matches) continue;
    const rect = item.getBoundingClientRect();
    const image = item.firstElementChild;
    if (noMotion) {
      image.style.removeProperty("transform");
      item.style.removeProperty("clip-path");
      continue;
    }
    if (rect.bottom < 0 || rect.top > height) continue;
    const travel = Math.max(
      0,
      Math.min(1, (height - rect.top) / (height + rect.height)),
    );
    if (item.classList.contains("note-img")) {
      const reveal = Math.max(
        0,
        Math.min(1, (height - rect.top) / (height * 0.48)),
      );
      item.style.clipPath = "inset(0 0 " + (1 - reveal) * 20 + "% 0)";
    }
    image.style.transform =
      "scale(" +
      (1.12 - 0.095 * travel) +
      ") translateY(" +
      (2.1 - 4.2 * travel) +
      "%)";
  }
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint);
}
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", schedule);
reduced.addEventListener("change", schedule);
window.addEventListener("pageshow", schedule);
paint();
