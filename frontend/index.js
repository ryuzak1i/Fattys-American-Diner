document.addEventListener("DOMContentLoaded", () => {
    /* ======================================================================
       1. PAGE LOADING SCREEN (Home page only on initial visit or reload)
       ====================================================================== */
    const pageLoader = document.getElementById("page-loader");
    if (pageLoader) {
        const navEntry = performance.getEntriesByType("navigation")[0];
        const isReload = navEntry && navEntry.type === "reload";
        const isFirstVisit = !sessionStorage.getItem("fattys_visited");

        if (isFirstVisit || isReload) {
            sessionStorage.setItem("fattys_visited", "1");
            const hideLoader = () => pageLoader.classList.add("hidden");
            window.addEventListener("load", () => setTimeout(hideLoader, 3200));
            setTimeout(hideLoader, 4500);
        } else {
            pageLoader.remove();
        }
    }

    /* ======================================================================
       2. STICKY NAVBAR SCROLL STATE (Slides in --red-deep background)
       ====================================================================== */
    const header = document.querySelector("header");
    if (header) {
        const updateHeaderState = () => {
            header.classList.toggle("scrolled", window.scrollY > 20);
        };

        updateHeaderState();
        window.addEventListener("scroll", updateHeaderState, { passive: true });
    }

    /* ======================================================================
       3. MENU HERO CAROUSEL (Side arrows, bottom dots, and touch swipe)
       ====================================================================== */
    const sliderWrapper = document.querySelector(".slider-wrapper");
    if (sliderWrapper) {
        const slider = sliderWrapper.querySelector(".slider");
        const slides = slider ? Array.from(slider.children) : [];
        const dots = Array.from(sliderWrapper.querySelectorAll(".slider-nav a"));
        const prevBtn = sliderWrapper.querySelector(".slider-arrow.prev");
        const nextBtn = sliderWrapper.querySelector(".slider-arrow.next");

        if (slider && slides.length > 0) {
            let currentIndex = 0;
            let autoSlideTimer = null;

            const goToSlide = (index) => {
                currentIndex = (index + slides.length) % slides.length;
                slider.style.transform = `translateX(-${currentIndex * 100}%)`;
                dots.forEach((dot, i) => {
                    dot.classList.toggle("active", i === currentIndex);
                });
            };

            const resetAutoSlide = () => {
                if (autoSlideTimer) clearInterval(autoSlideTimer);
                autoSlideTimer = setInterval(() => goToSlide(currentIndex + 1), 9000);
            };

            resetAutoSlide();

            prevBtn?.addEventListener("click", () => {
                goToSlide(currentIndex - 1);
                resetAutoSlide();
            });
            nextBtn?.addEventListener("click", () => {
                goToSlide(currentIndex + 1);
                resetAutoSlide();
            });

            dots.forEach((dot, i) => {
                dot.addEventListener("click", (e) => {
                    e.preventDefault();
                    goToSlide(i);
                    resetAutoSlide();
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
                    resetAutoSlide();
                }
            }, { passive: true });
        }
    }

    /* ======================================================================
       4. CART STATE & GLOBAL RIGHT-SIDE CART DRAWER (All public pages)
       ====================================================================== */
    const parsePrice = (priceStr) => {
        const match = String(priceStr || "").replace(/,/g, "").match(/\d+(\.\d+)?/);
        return match ? parseFloat(match[0]) : 0;
    };

    const formatPeso = (amount) => `₱ ${Number(amount || 0).toFixed(2)}`;

    const getCart = () => {
        try {
            return JSON.parse(localStorage.getItem("fattys_cart") || "[]");
        } catch {
            return [];
        }
    };

    const saveCart = (cart) => {
        localStorage.setItem("fattys_cart", JSON.stringify(cart));
        updateCartBadges();
        renderCartDrawer();
        renderCheckoutSummary();
    };

    const updateCartBadges = () => {
        const count = getCart().reduce((sum, item) => sum + (item.qty || 1), 0);
        document.querySelectorAll(".cart-badge").forEach((badge) => {
            badge.textContent = count;
        });
    };

    // Inject the right-side cart drawer & backdrop once on any page with a cart icon
    let cartDrawer = document.getElementById("cart-drawer");
    let cartBackdrop = document.getElementById("cart-backdrop");

    if (!cartDrawer && document.querySelector(".cart-icon-link")) {
        cartBackdrop = document.createElement("div");
        cartBackdrop.id = "cart-backdrop";
        cartBackdrop.className = "cart-backdrop";

        cartDrawer = document.createElement("aside");
        cartDrawer.id = "cart-drawer";
        cartDrawer.className = "cart-drawer";
        cartDrawer.setAttribute("aria-label", "Shopping Bag");
        cartDrawer.innerHTML = `
            <div class="cart-drawer-header">
                <h2>YOUR BAG</h2>
                <button type="button" id="close-cart-drawer" class="cart-drawer-close" aria-label="Close Bag">&times;</button>
            </div>
            <div id="drawer-items-list" class="cart-drawer-items"></div>
            <div class="cart-drawer-footer">
                <div class="drawer-subtotal-row">
                    <span>Subtotal</span>
                    <strong id="drawer-subtotal">₱ 0.00</strong>
                </div>
                <button type="button" id="drawer-checkout-btn" class="btn-drawer-checkout">CHECKOUT</button>
            </div>
        `;
        document.body.appendChild(cartBackdrop);
        document.body.appendChild(cartDrawer);
    }

    const openCartDrawer = () => {
        renderCartDrawer();
        cartDrawer?.classList.add("open");
        cartBackdrop?.classList.add("open");
    };

    const closeCartDrawer = () => {
        cartDrawer?.classList.remove("open");
        cartBackdrop?.classList.remove("open");
    };

    function renderCartDrawer() {
        const listEl = document.getElementById("drawer-items-list");
        const subtotalEl = document.getElementById("drawer-subtotal");
        const checkoutBtn = document.getElementById("drawer-checkout-btn");
        if (!listEl || !subtotalEl) return;

        const cart = getCart();
        if (cart.length === 0) {
            listEl.innerHTML = `<p class="drawer-empty-msg">Your bag is currently empty. <a href="menu.html">Browse the Menu</a> to add items.</p>`;
            subtotalEl.textContent = formatPeso(0);
            if (checkoutBtn) checkoutBtn.disabled = true;
            return;
        }

        if (checkoutBtn) checkoutBtn.disabled = false;
        let subtotal = 0;

        listEl.innerHTML = cart.map((item, idx) => {
            const unitPrice = parsePrice(item.price);
            subtotal += unitPrice * (item.qty || 1);
            return `
                <div class="drawer-item" data-index="${idx}">
                    <div class="drawer-item-info">
                        <strong>${item.title}</strong>
                        <span>${formatPeso(unitPrice)}</span>
                    </div>
                    <div class="drawer-item-controls">
                        <button type="button" class="drawer-qty-minus" aria-label="Decrease quantity">−</button>
                        <span>${item.qty || 1}</span>
                        <button type="button" class="drawer-qty-plus" aria-label="Increase quantity">+</button>
                        <button type="button" class="drawer-item-remove" aria-label="Remove item"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;
        }).join("");

        subtotalEl.textContent = formatPeso(subtotal);

        listEl.querySelectorAll(".drawer-item").forEach((row) => {
            const idx = Number(row.dataset.index);
            row.querySelector(".drawer-qty-minus")?.addEventListener("click", () => {
                const updated = getCart();
                if (updated[idx].qty > 1) {
                    updated[idx].qty -= 1;
                } else {
                    updated.splice(idx, 1);
                }
                saveCart(updated);
            });
            row.querySelector(".drawer-qty-plus")?.addEventListener("click", () => {
                const updated = getCart();
                updated[idx].qty = (updated[idx].qty || 1) + 1;
                saveCart(updated);
            });
            row.querySelector(".drawer-item-remove")?.addEventListener("click", () => {
                const updated = getCart();
                updated.splice(idx, 1);
                saveCart(updated);
            });
        });
    }

    // Open/close drawer listeners
    document.querySelectorAll(".cart-icon-link").forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            openCartDrawer();
        });
    });

    document.getElementById("close-cart-drawer")?.addEventListener("click", closeCartDrawer);
    cartBackdrop?.addEventListener("click", closeCartDrawer);

    // Checkout button inside the side cart drawer
    document.getElementById("drawer-checkout-btn")?.addEventListener("click", () => {
        const checkoutSection = document.getElementById("checkout");
        if (checkoutSection) {
            checkoutSection.hidden = false;
            renderCheckoutSummary();
            closeCartDrawer();
            checkoutSection.scrollIntoView({ behavior: "smooth" });
        } else {
            window.location.href = "ordernow.html?checkout=1#checkout";
        }
    });

    updateCartBadges();

    /* ======================================================================
       5. MENU PAGE: CONTINUOUS SCROLL-SPY FILTER BAR, CLICKABLE CARDS & (+)
       ====================================================================== */
    const menuCards = document.querySelectorAll(".menu-item-card");
    const filterButtons = document.querySelectorAll(".category-filter-bar .filter-btn");
    const categoryGroups = document.querySelectorAll(".menu-category-group");

    if (filterButtons.length > 0 && categoryGroups.length > 0) {
        const setActiveFilter = (category) => {
            filterButtons.forEach((btn) => {
                btn.classList.toggle("active", btn.dataset.category === category);
            });
        };

        // Clicking a filter button smoothly scrolls to that category section
        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const target = document.getElementById(`cat-${btn.dataset.category}`);
                if (target) {
                    setActiveFilter(btn.dataset.category);
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            });
        });

        // Scroll-spy: nothing selected at the very top; highlights active category on scroll
        const updateActiveCategoryOnScroll = () => {
            const triggerY = 220;
            let currentCategory = null;

            categoryGroups.forEach((group) => {
                const rect = group.getBoundingClientRect();
                if (rect.top <= triggerY && rect.bottom > 140) {
                    currentCategory = group.dataset.category;
                }
            });

            setActiveFilter(currentCategory);
        };

        updateActiveCategoryOnScroll();
        window.addEventListener("scroll", updateActiveCategoryOnScroll, { passive: true });
    }

    if (menuCards.length > 0) {
        menuCards.forEach((card) => {
            const title = card.querySelector(".dish-title")?.textContent.trim() || "Menu Item";
            const price = card.querySelector(".dish-price")?.textContent.trim() || "₱ 000.00";
            const desc = card.querySelector(".dish-desc")?.textContent.trim() || "";
            const img = card.querySelector(".card-image-box img")?.getAttribute("src") || "";
            const category = card.dataset.category || "";
            const badges = Array.from(card.querySelectorAll(".item-badge")).map((b) => ({
                text: b.textContent.trim(),
                isBestSeller: b.classList.contains("best-seller")
            }));

            // Quick-add (+) button adds directly to cart & opens side cart drawer
            card.querySelector(".btn-add-cart")?.addEventListener("click", (e) => {
                e.stopPropagation();
                const cart = getCart();
                const existing = cart.find((item) => item.title === title);
                if (existing) {
                    existing.qty = (existing.qty || 1) + 1;
                } else {
                    cart.push({ title, price, qty: 1 });
                }
                saveCart(cart);
                openCartDrawer();
            });

            // Clicking anywhere else on the card opens product-detail.html
            card.addEventListener("click", () => {
                localStorage.setItem("fattys_selected_product", JSON.stringify({ title, price, desc, img, category, badges }));
                window.location.href = `product-detail.html?item=${encodeURIComponent(title)}`;
            });
        });
    }

    /* ======================================================================
       6. PRODUCT DETAIL PAGE: LOAD ITEM, QUANTITY STEPPER & ADD TO CART
       ====================================================================== */
    const detailPage = document.getElementById("product-detail-page");
    if (detailPage) {
        let product = {
            title: "Fatty's Original",
            price: "₱ 200.00",
            desc: "Single smashed beef patty, melted cheddar cheese, onions, tangy pickles, and Fatty's signature Love Sauce.",
            img: "assets/menu-items/original-burger.png"
        };

        try {
            const saved = JSON.parse(localStorage.getItem("fattys_selected_product") || "null");
            if (saved && saved.title) product = saved;
        } catch {
            // Keep default product
        }

        const unitPrice = parsePrice(product.price) || 200;
        let qty = 1;

        const imgEl = document.getElementById("detail-img");
        const titleEl = document.getElementById("detail-title");
        const priceEl = document.getElementById("detail-price");
        const descEl = document.getElementById("detail-desc");
        const badgesEl = document.getElementById("detail-badges");
        const comboAddonEl = document.getElementById("detail-combo-addon");
        const comboBtn = document.getElementById("btn-add-fries-combo");
        const qtyValEl = document.getElementById("detail-qty-value");
        const totalEl = document.getElementById("detail-total-price");

        const enlargeTargets = [
            "fries supreme",
            "bacon original",
            "fatty's special",
            "xl hot honey chicken",
            "nacho supreme",
            "mozzarella sticks",
            "milkshake"
        ];
        const lowerTitle = product.title.toLowerCase();
        const shouldEnlarge = enlargeTargets.some((kw) => lowerTitle.includes(kw));

        if (imgEl && product.img) {
            imgEl.src = product.img;
            imgEl.alt = product.title;
            imgEl.classList.toggle("enlarge-detail", shouldEnlarge);
        }
        if (titleEl) titleEl.textContent = product.title;
        if (priceEl) priceEl.textContent = unitPrice > 0 ? formatPeso(unitPrice) : product.price;
        if (descEl && product.desc) descEl.textContent = product.desc;
        if (badgesEl) {
            const badges = Array.isArray(product.badges) ? product.badges : [];
            badgesEl.innerHTML = badges.map((b) =>
                `<span class="item-badge${b.isBestSeller ? " best-seller" : ""}">${b.text}</span>`
            ).join("");
        }

        // Show Fatty's French Fries (+₱30.00) combo add-on only for burgers
        const isBurger = product.category === "burger" ||
            ["original", "special", "chicken sandwich", "burger"].some((kw) => lowerTitle.includes(kw));
        let includeFriesCombo = false;

        if (comboAddonEl) {
            comboAddonEl.hidden = !isBurger;
        }

        const syncDetailTotals = () => {
            const comboAdd = includeFriesCombo ? 30 * qty : 0;
            if (qtyValEl) qtyValEl.textContent = qty;
            if (totalEl) totalEl.textContent = formatPeso(unitPrice * qty + comboAdd);
        };
        syncDetailTotals();

        comboBtn?.addEventListener("click", () => {
            includeFriesCombo = !includeFriesCombo;
            comboBtn.classList.toggle("added", includeFriesCombo);
            comboBtn.innerHTML = includeFriesCombo
                ? '<i class="fa-solid fa-check" aria-hidden="true"></i>'
                : '<i class="fa-solid fa-plus" aria-hidden="true"></i>';
            syncDetailTotals();
        });

        document.getElementById("detail-qty-minus")?.addEventListener("click", () => {
            if (qty > 1) {
                qty -= 1;
                syncDetailTotals();
            }
        });

        document.getElementById("detail-qty-plus")?.addEventListener("click", () => {
            qty += 1;
            syncDetailTotals();
        });

        document.getElementById("detail-add-btn")?.addEventListener("click", () => {
            const cart = getCart();
            const existing = cart.find((item) => item.title === product.title);
            if (existing) {
                existing.qty = (existing.qty || 1) + qty;
            } else {
                cart.push({ title: product.title, price: formatPeso(unitPrice), qty });
            }

            if (includeFriesCombo) {
                const comboTitle = "Fatty's French Fries (Combo)";
                const existingCombo = cart.find((item) => item.title === comboTitle);
                if (existingCombo) {
                    existingCombo.qty = (existingCombo.qty || 1) + qty;
                } else {
                    cart.push({ title: comboTitle, price: "₱ 30.00", qty });
                }
            }

            saveCart(cart);
            openCartDrawer();
        });
    }

    /* ======================================================================
       7. ORDER NOW PAGE: GOOGLE MAPS + BURGER PINS, BRANCH CONFIRM & CHECKOUT
       ====================================================================== */
    const branchCards = document.querySelectorAll(".branch-card");
    const mapContainerEl = document.getElementById("leaflet-map");
    const selectorView = document.getElementById("branch-selector-view");
    const confirmView = document.getElementById("branch-confirm-view");
    let pendingBranchCard = null;
    let leafletMap = null;
    const branchMarkers = {};

    // Initialize Leaflet map with Google Maps tiles & custom burger icon pins
    if (mapContainerEl && typeof L !== "undefined") {
        leafletMap = L.map("leaflet-map", { zoomControl: true }).setView([14.52, 120.96], 11);

        L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
            maxZoom: 19,
            attribution: "&copy; Google Maps"
        }).addTo(leafletMap);

        const burgerPinIcon = L.divIcon({
            className: "burger-map-marker",
            html: `<div class="burger-pin-badge"><i class="fa-solid fa-burger"></i></div>`,
            iconSize: [44, 44],
            iconAnchor: [22, 44],
            popupAnchor: [0, -44]
        });

        branchCards.forEach((card) => {
            const branchId = card.dataset.branch;
            const lat = parseFloat(card.dataset.lat);
            const lng = parseFloat(card.dataset.lng);
            const name = card.querySelector(".branch-name")?.textContent.trim() || "Fatty's American Diner";
            const address = card.querySelector(".branch-address")?.textContent.trim() || "";

            if (!isNaN(lat) && !isNaN(lng)) {
                const marker = L.marker([lat, lng], { icon: burgerPinIcon })
                    .addTo(leafletMap)
                    .bindPopup(`<strong>${name}</strong><br>${address}`);
                branchMarkers[branchId] = marker;
            }
        });
    }

    if (branchCards.length > 0) {
        branchCards.forEach((card) => {
            card.addEventListener("click", () => {
                // If already active, no confirmation needed
                if (card.classList.contains("active")) return;

                // Show branch change confirmation inside the right side tab
                pendingBranchCard = card;
                if (selectorView && confirmView) {
                    selectorView.hidden = true;
                    confirmView.hidden = false;
                }
            });
        });

        document.getElementById("confirm-branch-yes")?.addEventListener("click", () => {
            if (pendingBranchCard) {
                branchCards.forEach((c) => {
                    c.classList.remove("active");
                    const btn = c.querySelector(".btn-select-branch");
                    if (btn) btn.textContent = "SELECT BRANCH";
                });
                pendingBranchCard.classList.add("active");
                const btn = pendingBranchCard.querySelector(".btn-select-branch");
                if (btn) btn.textContent = "SELECTED ✓";

                const branchId = pendingBranchCard.dataset.branch;
                const lat = parseFloat(pendingBranchCard.dataset.lat);
                const lng = parseFloat(pendingBranchCard.dataset.lng);

                if (leafletMap && !isNaN(lat) && !isNaN(lng)) {
                    leafletMap.flyTo([lat, lng], 15, { duration: 0.9 });
                    branchMarkers[branchId]?.openPopup();
                }
                pendingBranchCard = null;
            }
            if (selectorView && confirmView) {
                confirmView.hidden = true;
                selectorView.hidden = false;
            }
        });

        document.getElementById("confirm-branch-cancel")?.addEventListener("click", () => {
            pendingBranchCard = null;
            if (selectorView && confirmView) {
                confirmView.hidden = true;
                selectorView.hidden = false;
            }
        });
    }

    // Pickup / Delivery toggle buttons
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

    // Branch search filter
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

    // Render checkout summary & reveal #checkout when navigated from basket Checkout
    function renderCheckoutSummary() {
        const cartItemsEl = document.getElementById("cart-items");
        const subtotalEl = document.getElementById("cart-subtotal");
        const totalEl = document.getElementById("cart-total");
        if (!cartItemsEl || !subtotalEl || !totalEl) return;

        const cart = getCart();
        if (cart.length === 0) {
            cartItemsEl.innerHTML = `<p class="cart-empty-msg">Your bag is currently empty. <a href="menu.html">Browse the Menu</a> to add items.</p>`;
            subtotalEl.textContent = formatPeso(0);
            totalEl.textContent = formatPeso(0);
            return;
        }

        let subtotal = 0;
        cartItemsEl.innerHTML = cart.map((item) => {
            const unitPrice = parsePrice(item.price);
            const lineTotal = unitPrice * (item.qty || 1);
            subtotal += lineTotal;
            return `
                <div class="total-row">
                    <span>${item.title} × ${item.qty || 1}</span>
                    <span>${formatPeso(lineTotal)}</span>
                </div>
            `;
        }).join("");

        subtotalEl.textContent = formatPeso(subtotal);
        totalEl.textContent = formatPeso(subtotal);
    }

    const checkoutSection = document.getElementById("checkout");
    if (checkoutSection) {
        const params = new URLSearchParams(window.location.search);
        if (params.get("checkout") === "1") {
            checkoutSection.hidden = false;
            renderCheckoutSummary();
            checkoutSection.scrollIntoView({ behavior: "smooth" });
        }
    }

    /* ======================================================================
       8. HOME FEATURED ITEMS CAROUSEL (Cycles cards & updates description)
       ====================================================================== */
    const featuredSection = document.getElementById("featured-items");
    if (featuredSection) {
        const prevFeaturedBtn = document.getElementById("prev-btn");
        const nextFeaturedBtn = document.getElementById("next-btn");
        const prevImg = featuredSection.querySelector(".carousel-card.prev img");
        const activeImg = featuredSection.querySelector(".carousel-card.active img");
        const nextImg = featuredSection.querySelector(".carousel-card.next img");
        const titleEl = featuredSection.querySelector(".featured-item-title");
        const descEl = featuredSection.querySelector(".featured-item-desc");

        const featuredItems = [
            {
                title: "Crispy Mozzarella Sticks",
                desc: "Golden, crispy mozzarella sticks with a stretchy cheese center, served with our signature marinara dipping sauce.",
                img: "assets/menu-items/mozarella-sticks.png"
            },
            {
                title: "Hot Honey Crispy Chicken",
                desc: "Crunchy buttermilk-fried chicken fillet glazed in our signature sweet-heat hot honey sauce, topped with tangy dill pickles on a toasted brioche bun.",
                img: "assets/menu-items/chicken-burger.png"
            },
            {
                title: "Loaded Diner Fries",
                desc: "Crispy golden fries loaded with smashed burger bits, smoky bacon, warm cheese sauce, and Fatty's signature Love Sauce.",
                img: "assets/menu-items/fries-supreme.png"
            }
        ];

        let activeIdx = 1; // Starts on Hot Honey Crispy Chicken

        const renderFeatured = () => {
            const total = featuredItems.length;
            const prevItem = featuredItems[(activeIdx - 1 + total) % total];
            const activeItem = featuredItems[activeIdx];
            const nextItem = featuredItems[(activeIdx + 1) % total];

            if (prevImg) { prevImg.src = prevItem.img; prevImg.alt = prevItem.title; }
            if (activeImg) { activeImg.src = activeItem.img; activeImg.alt = activeItem.title; }
            if (nextImg) { nextImg.src = nextItem.img; nextImg.alt = nextItem.title; }
            if (titleEl) titleEl.textContent = activeItem.title;
            if (descEl) descEl.textContent = activeItem.desc;
        };

        prevFeaturedBtn?.addEventListener("click", () => {
            activeIdx = (activeIdx - 1 + featuredItems.length) % featuredItems.length;
            renderFeatured();
        });

        nextFeaturedBtn?.addEventListener("click", () => {
            activeIdx = (activeIdx + 1) % featuredItems.length;
            renderFeatured();
        });
    }
});
