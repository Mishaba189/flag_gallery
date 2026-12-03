/* =========================================
1. GET HTML ELEMENTS
========================================= */

const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");
const filterButtons = document.querySelectorAll(".filter-btn");
const flagGrid = document.getElementById("flagGrid");
const flagCards = Array.from(document.querySelectorAll(".flag-card"));
const resultCount = document.getElementById("resultCount");
const resultLabel = document.getElementById("resultLabel");
const noResults = document.getElementById("noResults");
const sortSelect = document.getElementById("sortSelect");
const heroCountryCount = document.getElementById("heroCountryCount");
const xrayToggle = document.getElementById("xrayToggle");

const ribbonTrack = document.getElementById("ribbonTrack");
const ribbonDots = document.getElementById("ribbonDots");

/* =========================================
2. STORE ORIGINAL CARD ORDER
========================================= */

flagCards.forEach((card, index) => {
    card.dataset.originalOrder = index;
});
/* =========================================
3. HERO WAVING RIBBON (6 FLAGS TOGETHER PER BATCH)
========================================= */

const BATCH_SIZE = 6;
const ROTATE_INTERVAL_MS = 4000; // Change batch every 4 seconds
const SWAP_FADE_MS = 320;
let ribbonTimer = null;
let currentBatch = 0;

// Extract the raw .flag HTML from every card in the gallery
const allFlagHTML = flagCards
    .map(card => {
        const flagEl = card.querySelector(".flag") || card.querySelector(".flag-holder > div");
        return flagEl ? flagEl.outerHTML : null;
    })
    .filter(Boolean);

const totalBatches = Math.ceil(allFlagHTML.length / BATCH_SIZE);

function getBatchFlags(batchIndex) {
    const start = batchIndex * BATCH_SIZE;
    const slotsToShow = Math.min(BATCH_SIZE, allFlagHTML.length);

    return Array.from({ length: slotsToShow }, (_, i) => {
        return allFlagHTML[(start + i) % allFlagHTML.length];
    });
}

function initRibbonBatch() {
    if (!ribbonTrack || allFlagHTML.length === 0) return;

    const flags = getBatchFlags(currentBatch);

    ribbonTrack.innerHTML = flags
        .map((flagHTML, idx) => {
            const tiltClass = idx % 2 === 0 ? "tilt-left" : "tilt-right";
            return `<div class="ribbon-flag ${tiltClass}">${flagHTML}</div>`;
        })
        .join("");

    if (ribbonDots) {
        ribbonDots.innerHTML = Array.from({ length: totalBatches })
            .map((_, i) => `<span class="ribbon-dot ${i === currentBatch ? "active" : ""}"></span>`)
            .join("");
    }
}

function swapAllSixTogether() {
    if (!ribbonTrack || totalBatches <= 1) return;

    currentBatch = (currentBatch + 1) % totalBatches;
    const nextFlags = getBatchFlags(currentBatch);
    const slots = Array.from(ribbonTrack.children);

    if (ribbonDots) {
        Array.from(ribbonDots.children).forEach((dot, i) => {
            dot.classList.toggle("active", i === currentBatch);
        });
    }

    // Fade out all 6 flags inside their frames at once
    slots.forEach(slot => slot.classList.add("is-swapping"));

    setTimeout(() => {
        slots.forEach((slot, idx) => {
            slot.innerHTML = nextFlags[idx];
        });
        void ribbonTrack.offsetWidth;
        slots.forEach(slot => slot.classList.remove("is-swapping"));
    }, SWAP_FADE_MS);
}

function startRibbonRotation() {
    if (!ribbonTrack || totalBatches <= 1) return;
    stopRibbonRotation();
    ribbonTimer = setInterval(swapAllSixTogether, ROTATE_INTERVAL_MS);
}

function stopRibbonRotation() {
    if (ribbonTimer) {
        clearInterval(ribbonTimer);
        ribbonTimer = null;
    }
}

// Pause rotation when hovering over the waving flags
ribbonTrack?.addEventListener("mouseenter", stopRibbonRotation);
ribbonTrack?.addEventListener("mouseleave", startRibbonRotation);
/* =========================================
4. FILTER AND SEARCH FUNCTION
========================================= */

let selectedContinent = "all";

function updateGallery() {
    const searchText = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let visibleCount = 0;

    flagCards.forEach(card => {
        const countryName = (card.dataset.name || "").toLowerCase();
        const continent = card.dataset.continent || "";
        const countryCode = (card.dataset.code || "").toLowerCase();

        const matchesSearch =
            countryName.includes(searchText) ||
            countryCode.includes(searchText);

        const matchesContinent =
            selectedContinent === "all" ||
            continent === selectedContinent;

        if (matchesSearch && matchesContinent) {
            card.style.display = "";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    if (resultCount) resultCount.textContent = visibleCount;
    if (resultLabel) {
        resultLabel.textContent = visibleCount === 1 ? "country" : "countries";
    }

    if (noResults) noResults.hidden = visibleCount !== 0;
    if (clearSearch) {
        clearSearch.style.display = searchText.length > 0 ? "block" : "none";
    }
}

/* =========================================
5. EVENT LISTENERS
========================================= */

searchInput?.addEventListener("input", updateGallery);

clearSearch?.addEventListener("click", () => {
    searchInput.value = "";
    updateGallery();
    searchInput.focus();
});

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn => btn.classList.remove("active"));
        button.classList.add("active");
        selectedContinent = button.dataset.continent;
        updateGallery();
    });
});

sortSelect?.addEventListener("change", () => {
    const sortValue = sortSelect.value;
    let sortedCards = [...flagCards];

    if (sortValue === "az") {
        sortedCards.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
    } else if (sortValue === "za") {
        sortedCards.sort((a, b) => b.dataset.name.localeCompare(a.dataset.name));
    } else {
        sortedCards.sort((a, b) => Number(a.dataset.originalOrder) - Number(b.dataset.originalOrder));
    }

    sortedCards.forEach(card => flagGrid?.appendChild(card));
    updateGallery();
});

xrayToggle?.addEventListener("click", () => {
    document.body.classList.toggle("xray-mode");
    xrayToggle.classList.toggle("active");
});

/* =========================================
6. INITIALIZE GALLERY & RIBBON
========================================= */

if (heroCountryCount) heroCountryCount.textContent = flagCards.length;

initRibbonBatch();
startRibbonRotation();
updateGallery();