document.addEventListener("DOMContentLoaded", () => {
    // Page loading screen (only on initial website open or home tab reload)
    const pageLoader = document.getElementById("page-loader");
    if (pageLoader) {
        const navEntry = performance.getEntriesByType("navigation")[0];
        const isReload = navEntry && navEntry.type === "reload";
        const isFirstVisit = !sessionStorage.getItem("fattys_visited");

        if (isFirstVisit || isReload) {
            sessionStorage.setItem("fattys_visited", "1");
            const hideLoader = () => pageLoader.classList.add("hidden");
            window.addEventListener("load", () => setTimeout(hideLoader, 450));
            setTimeout(hideLoader, 2000);
        } else {
            pageLoader.remove();
        }
    }

    // Sticky navbar scroll state
    const header = document.querySelector("header");
    if (header) {
        const updateHeaderState = () => {
            header.classList.toggle("scrolled", window.scrollY > 20);
        };

        updateHeaderState();
        window.addEventListener("scroll", updateHeaderState, { passive: true });
    }

    // Menu hero carousel (arrows, dots, and touch swipe)
    const sliderWrapper = document.querySelector(".slider-wrapper");
    if (sliderWrapper) {
        const slider = sliderWrapper.querySelector(".slider");
        const slides = slider ? Array.from(slider.children) : [];
        const dots = Array.from(sliderWrapper.querySelectorAll(".slider-nav a"));
        const prevBtn = sliderWrapper.querySelector(".slider-arrow.prev");
        const nextBtn = sliderWrapper.querySelector(".slider-arrow.next");

        if (slider && slides.length > 0) {
            let currentIndex = 0;

            const goToSlide = (index) => {
                currentIndex = (index + slides.length) % slides.length;
                slider.style.transform = `translateX(-${currentIndex * 100}%)`;
                dots.forEach((dot, i) => {
                    dot.classList.toggle("active", i === currentIndex);
                });
            };

            prevBtn?.addEventListener("click", () => goToSlide(currentIndex - 1));
            nextBtn?.addEventListener("click", () => goToSlide(currentIndex + 1));

            dots.forEach((dot, i) => {
                dot.addEventListener("click", (e) => {
                    e.preventDefault();
                    goToSlide(i);
                });
            });

            let touchStartX = 0;
            sliderWrapper.addEventListener("touchstart", (e) => {
                touchStartX = e.changedTouches[0].clientX;
            }, { passive: true });

            sliderWrapper.addEventListener("touchend", (e) => {
                const deltaX = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(deltaX) > 40) {
                    goToSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
                }
            }, { passive: true });
        }
    }

    // Cart badge sync from localStorage
    const getCart = () => {
        try {
            return JSON.parse(localStorage.getItem("fattys_cart") || "[]");
        } catch {
            return [];
        }
    };

    const updateCartBadges = () => {
        const count = getCart().reduce((sum, item) => sum + (item.qty || 1), 0);
        document.querySelectorAll(".cart-badge").forEach((badge) => {
            badge.textContent = count;
        });
    };
    updateCartBadges();

    // Menu cards clickable -> add to cart & redirect to ordernow.html#checkout
    const menuCards = document.querySelectorAll(".menu-item-card");
    if (menuCards.length > 0) {
        menuCards.forEach((card) => {
            card.addEventListener("click", () => {
                const title = card.querySelector(".dish-title")?.textContent.trim() || "Menu Item";
                const price = card.querySelector(".dish-price")?.textContent.trim() || "₱ 000.00";
                const cart = getCart();
                const existing = cart.find((item) => item.title === title);
                if (existing) {
                    existing.qty = (existing.qty || 1) + 1;
                } else {
                    cart.push({ title, price, qty: 1 });
                }
                localStorage.setItem("fattys_cart", JSON.stringify(cart));
                updateCartBadges();
                window.location.href = "ordernow.html#checkout";
            });
        });
    }

    // Order Now page: branch selection + Google Maps embed + fulfillment toggle + search
    const branchCards = document.querySelectorAll(".branch-card");
    const mapFrame = document.getElementById("google-map-frame");
    if (branchCards.length > 0) {
        branchCards.forEach((card) => {
            card.addEventListener("click", () => {
                branchCards.forEach((c) => {
                    c.classList.remove("active");
                    const btn = c.querySelector(".btn-select-branch");
                    if (btn) btn.textContent = "SELECT BRANCH";
                });
                card.classList.add("active");
                const btn = card.querySelector(".btn-select-branch");
                if (btn) btn.textContent = "SELECTED ✓";

                const query = card.dataset.mapQuery;
                if (mapFrame && query) {
                    mapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
                }
            });
        });
    }

    const fulfillmentBtns = document.querySelectorAll(".fulfillment-toggle .toggle-btn");
    fulfillmentBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            fulfillmentBtns.forEach((b) => {
                b.classList.remove("active");
                b.setAttribute("aria-selected", "false");
            });
            btn.classList.add("active");
            btn.setAttribute("aria-selected", "true");
        });
    });

    const branchSearch = document.getElementById("branch-search");
    if (branchSearch && branchCards.length > 0) {
        branchSearch.addEventListener("input", () => {
            const term = branchSearch.value.trim().toLowerCase();
            branchCards.forEach((card) => {
                const text = card.textContent.toLowerCase();
                card.style.display = text.includes(term) ? "" : "none";
            });
        });
    }
});
