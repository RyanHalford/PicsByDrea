const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  primaryNav.classList.toggle("is-open", !isOpen);
});

primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    primaryNav.classList.remove("is-open");
  });
});

const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox.querySelector("img");
const lightboxCaption = lightbox.querySelector("p");
const showcase = document.querySelector(".showcase-carousel");
const showcaseImage = document.querySelector("#showcase-image");
const showcasePhoto = document.querySelector("#showcase-photo");
const showcaseCaption = document.querySelector("#showcase-caption");
const showcaseCount = document.querySelector("#showcase-count");
const showcaseDots = document.querySelector("#showcase-dots");
const showcaseStatus = document.querySelector("#showcase-status");
const pauseButton = document.querySelector("#showcase-pause");
const filterButtons = document.querySelectorAll(".filter-button");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let slides = [];
let visibleSlides = [];
let currentSlide = 0;
let autoPlayTimer;
let userPaused = reducedMotion;
let pointerInside = false;
let focusInside = false;

function stopAutoPlay() {
  window.clearInterval(autoPlayTimer);
}

function startAutoPlay() {
  stopAutoPlay();
  if (userPaused || pointerInside || focusInside || visibleSlides.length < 2) return;
  autoPlayTimer = window.setInterval(() => showSlide(currentSlide + 1), 5000);
}

function updatePauseButton() {
  pauseButton.textContent = userPaused ? "▶" : "Ⅱ";
  pauseButton.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow");
}

function showSlide(index) {
  if (!visibleSlides.length) return;
  currentSlide = (index + visibleSlides.length) % visibleSlides.length;
  const slide = visibleSlides[currentSlide];
  showcaseImage.classList.add("is-changing");
  showcaseImage.src = slide.src;
  showcaseImage.alt = slide.alt;
  showcaseCaption.textContent = slide.caption;
  showcasePhoto.setAttribute("aria-label", `Open photo: ${slide.caption}`);
  showcaseCount.textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(visibleSlides.length).padStart(2, "0")}`;
  showcaseDots.replaceChildren();

  visibleSlides.forEach((item, dotIndex) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "showcase-dot";
    dot.setAttribute("aria-label", `Show photo ${dotIndex + 1}: ${item.caption}`);
    dot.setAttribute("aria-pressed", String(dotIndex === currentSlide));
    if (dotIndex === currentSlide) dot.classList.add("is-active");
    dot.addEventListener("click", () => showSlide(dotIndex));
    showcaseDots.append(dot);
  });
  requestAnimationFrame(() => showcaseImage.classList.remove("is-changing"));
}

function applyFilter(filter) {
  visibleSlides = filter === "all" ? slides : slides.filter((slide) => slide.category === filter);
  currentSlide = 0;
  showcaseStatus.textContent = visibleSlides.length ? "" : "No photos in this collection yet.";
  showcasePhoto.hidden = !visibleSlides.length;
  showcaseCount.hidden = !visibleSlides.length;
  showcaseDots.hidden = !visibleSlides.length;
  if (visibleSlides.length) showSlide(0);
  startAutoPlay();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    applyFilter(button.dataset.filter);
  });
});

document.querySelector("#showcase-previous").addEventListener("click", () => showSlide(currentSlide - 1));
document.querySelector("#showcase-next").addEventListener("click", () => showSlide(currentSlide + 1));
pauseButton.addEventListener("click", () => {
  userPaused = !userPaused;
  updatePauseButton();
  startAutoPlay();
});

showcase.addEventListener("pointerenter", () => {
  pointerInside = true;
  stopAutoPlay();
});
showcase.addEventListener("pointerleave", () => {
  pointerInside = false;
  startAutoPlay();
});
showcase.addEventListener("focusin", () => {
  focusInside = true;
  stopAutoPlay();
});
showcase.addEventListener("focusout", (event) => {
  if (!showcase.contains(event.relatedTarget)) {
    focusInside = false;
    startAutoPlay();
  }
});

showcasePhoto.addEventListener("click", () => {
  const slide = visibleSlides[currentSlide];
  if (!slide) return;
  lightboxImage.src = slide.src;
  lightboxImage.alt = slide.alt;
  lightboxCaption.textContent = slide.caption;
  lightbox.showModal();
});

fetch("photos/showcase.json")
  .then((response) => {
    if (!response.ok) throw new Error(`Showcase file returned ${response.status}`);
    return response.json();
  })
  .then((content) => {
    if (!Array.isArray(content.slides) || content.slides.length === 0) {
      throw new Error("Showcase file must contain at least one slide.");
    }
    slides = content.slides;
    if (content.aboutImage) {
      const aboutFrame = document.querySelector(".about-photo-empty");
      const aboutImage = document.createElement("img");
      aboutImage.className = "about-photo-image";
      aboutImage.alt = "Drea, photographer and professional sunshine chaser";
      aboutImage.addEventListener("load", () => aboutFrame.classList.add("has-portrait"), { once: true });
      aboutImage.addEventListener("error", () => {
        console.error(`Could not load About portrait: ${content.aboutImage}`);
        aboutImage.remove();
      }, { once: true });
      aboutImage.src = content.aboutImage;
      aboutFrame.prepend(aboutImage);
    }
    applyFilter("all");
    updatePauseButton();
  })
  .catch((error) => {
    console.error("Could not load photos/showcase.json:", error);
    showcaseStatus.textContent = "The photo slideshow couldn't load. Please check photos/showcase.json.";
  });

lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});

document.querySelector("#year").textContent = new Date().getFullYear();

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".showcase-carousel, .step, .review-card, .faq-list details").forEach((item) => {
    item.setAttribute("data-reveal", "");
    revealObserver.observe(item);
  });
}
