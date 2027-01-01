// Principle × Capability Card Flip: hover on pointer-fine, click & keyboard accessible everywhere.
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
document.querySelectorAll<HTMLElement>("[data-pcard]").forEach((card) => {
  card.addEventListener("mouseenter", () => canHover.matches && card.classList.add("is-flipped"));
  card.addEventListener("mouseleave", () => canHover.matches && card.classList.remove("is-flipped"));
  card.addEventListener("click", () => card.classList.toggle("is-flipped"));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      card.classList.toggle("is-flipped");
    }
  });
});

export {};
