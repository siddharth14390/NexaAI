
// NEXAAI - MAIN JAVASCRIPT

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const toolCards = document.querySelectorAll(".tool-card");
const filterButtons = document.querySelectorAll(".filter-btn");
const noResults = document.getElementById("noResults");

// MOBILE MENU
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

menuBtn.addEventListener("click", () => {
  navLinks.classList.toggle("show");
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("show");
  });
});

// SEARCH AND FILTER
let activeCategory = "all";

function filterTools() {
  const search = searchInput.value.toLowerCase().trim();
  let visible = 0;

  toolCards.forEach(card => {
    const name = card.dataset.name.toLowerCase();
    const category = card.dataset.category;

    const matchesSearch = name.includes(search);
    const matchesCategory =
      activeCategory === "all" ||
      category === activeCategory;

    const show = matchesSearch && matchesCategory;

    card.style.display = show ? "block" : "none";

    if (show) visible++;
  });

  noResults.hidden = visible !== 0;
}

searchInput.addEventListener("input", filterTools);
searchBtn.addEventListener("click", filterTools);

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn =>
      btn.classList.remove("active")
    );

    button.classList.add("active");
    activeCategory = button.dataset.category;
    filterTools();
  });
});

// OPEN SEPARATE TOOL PAGES
const toolPages = {
  writer: "tools/writer.html",
  study: "tools/study.html",
  summarizer: "tools/summarizer.html",
  coding: "tools/coding.html",
  planner: "tools/planner.html",
  prompt: "tools/prompt.html"
};

document.querySelectorAll(".tool-open").forEach(button => {
  button.addEventListener("click", () => {
    const tool = button.dataset.tool;
    const page = toolPages[tool];

    if (page) {
      window.location.href = page;
    }
  });
});

// SMOOTH SCROLL
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", event => {
    const target = document.querySelector(link.getAttribute("href"));

    if (target) {
      event.preventDefault();
      target.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });
});

// LOGIN PLACEHOLDER
document.getElementById("loginBtn").addEventListener("click", () => {
  alert("Login feature is coming soon!");
});
