(function () {
  "use strict";

  var viewport = document.getElementById("viewport");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var prevBtn = document.getElementById("prev-btn");
  var nextBtn = document.getElementById("next-btn");
  var dotsBox = document.getElementById("dots");
  if (!viewport || !cards.length) return;

  var activeIndex = 0;
  var dots = cards.map(function (_, index) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel__dot";
    dot.setAttribute("aria-label", "Ir al proyecto " + (index + 1));
    dot.addEventListener("click", function () { goTo(index); });
    dotsBox.appendChild(dot);
    return dot;
  });

  function centerOf(card) {
    return card.offsetLeft + card.offsetWidth / 2;
  }

  function goTo(index) {
    activeIndex = Math.max(0, Math.min(cards.length - 1, index));
    var target = centerOf(cards[activeIndex]) - viewport.clientWidth / 2;
    viewport.scrollTo({ left: target, behavior: "smooth" });
    render();
  }

  function render() {
    cards.forEach(function (card, index) {
      card.classList.toggle("is-active", index === activeIndex);
    });
    dots.forEach(function (dot, index) {
      dot.classList.toggle("is-active", index === activeIndex);
    });
    if (prevBtn) prevBtn.disabled = activeIndex === 0;
    if (nextBtn) nextBtn.disabled = activeIndex === cards.length - 1;
  }

  function syncFromScroll() {
    var middle = viewport.scrollLeft + viewport.clientWidth / 2;
    var closest = 0;
    var best = Infinity;
    cards.forEach(function (card, index) {
      var distance = Math.abs(centerOf(card) - middle);
      if (distance < best) { best = distance; closest = index; }
    });
    if (closest !== activeIndex) {
      activeIndex = closest;
      render();
    }
  }

  var scrollTimer = null;
  viewport.addEventListener("scroll", function () {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(syncFromScroll, 60);
  }, { passive: true });

  if (prevBtn) prevBtn.addEventListener("click", function () { goTo(activeIndex - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { goTo(activeIndex + 1); });

  document.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") goTo(activeIndex - 1);
    if (event.key === "ArrowRight") goTo(activeIndex + 1);
  });

  /* Arrastre con el cursor (en pantallas táctiles manda el deslizamiento nativo) */
  var dragging = false;
  var startX = 0;
  var startScroll = 0;
  var moved = false;

  viewport.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "mouse") return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startScroll = viewport.scrollLeft;
    viewport.classList.add("is-dragging");
  });

  viewport.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    var delta = event.clientX - startX;
    if (Math.abs(delta) > 6) moved = true;
    viewport.scrollLeft = startScroll - delta;
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove("is-dragging");
    syncFromScroll();
    goTo(activeIndex);
  }
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("pointerleave", endDrag);

  /* Si hubo arrastre, el clic no debe abrir el proyecto */
  viewport.addEventListener("click", function (event) {
    if (moved) {
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    }
  }, true);

  window.addEventListener("resize", function () { goTo(activeIndex); });
  render();
})();
