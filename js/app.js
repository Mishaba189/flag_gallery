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
3. HERO WAVING RIBBON (RESPONSIVE BATCH COUNT)
========================================= */

const ROTATE_INTERVAL_MS = 4000; // Change batch every 4 seconds
const SWAP_FADE_MS = 320;
let ribbonTimer = null;
let currentBatch = 0;
let activeBatchSize = getBatchSize();

// Extract the raw .flag HTML from every card in the gallery
const allFlagHTML = flagCards
    .map(card => {
        const flagEl = card.querySelector(".flag") || card.querySelector(".flag-holder > div");
        return flagEl ? flagEl.outerHTML : null;
    })
    .filter(Boolean);

function getBatchSize() {
    if (window.innerWidth <= 650) return 3;
    if (window.innerWidth <= 1000) return 4;
    return 6;
}

function getTotalBatches(batchSize = activeBatchSize) {
    return Math.max(1, Math.ceil(allFlagHTML.length / batchSize));
}

function getBatchFlags(batchIndex, batchSize = activeBatchSize) {
    const start = batchIndex * batchSize;
    const slotsToShow = Math.min(batchSize, allFlagHTML.length);

    return Array.from({ length: slotsToShow }, (_, i) => {
        return allFlagHTML[(start + i) % allFlagHTML.length];
    });
}

function renderDots(totalBatches) {
    if (!ribbonDots) return;
    const safeBatch = currentBatch % totalBatches;
    ribbonDots.innerHTML = Array.from({ length: totalBatches })
        .map((_, i) => `<span class="ribbon-dot ${i === safeBatch ? "active" : ""}"></span>`)
        .join("");
}

function initRibbonBatch() {
    if (!ribbonTrack || allFlagHTML.length === 0) return;

    activeBatchSize = getBatchSize();
    const totalBatches = getTotalBatches(activeBatchSize);
    currentBatch = currentBatch % totalBatches;

    const flags = getBatchFlags(currentBatch, activeBatchSize);

    ribbonTrack.innerHTML = flags
        .map((flagHTML, idx) => {
            const tiltClass = idx % 2 === 0 ? "tilt-left" : "tilt-right";
            return `<div class="ribbon-flag ${tiltClass}">${flagHTML}</div>`;
        })
        .join("");

    renderDots(totalBatches);
}

function swapRibbonBatch() {
    const nextSize = getBatchSize();
    if (nextSize !== activeBatchSize) {
        initRibbonBatch();
        return;
    }

    const totalBatches = getTotalBatches(activeBatchSize);
    if (!ribbonTrack || totalBatches <= 1) return;

    currentBatch = (currentBatch + 1) % totalBatches;
    const nextFlags = getBatchFlags(currentBatch, activeBatchSize);
    const slots = Array.from(ribbonTrack.children);

    renderDots(totalBatches);

    // Fade out all flags inside their frames at once
    slots.forEach(slot => slot.classList.add("is-swapping"));

    setTimeout(() => {
        slots.forEach((slot, idx) => {
            if (nextFlags[idx]) slot.innerHTML = nextFlags[idx];
        });
        void ribbonTrack.offsetWidth;
        slots.forEach(slot => slot.classList.remove("is-swapping"));
    }, SWAP_FADE_MS);
}

function startRibbonRotation() {
    if (!ribbonTrack || allFlagHTML.length <= 1) return;
    stopRibbonRotation();
    ribbonTimer = setInterval(swapRibbonBatch, ROTATE_INTERVAL_MS);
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

// Adjust visible flag count when resizing across breakpoints
let resizeTimer = null;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        if (getBatchSize() !== activeBatchSize) {
            initRibbonBatch();
        }
    }, 150);
});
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