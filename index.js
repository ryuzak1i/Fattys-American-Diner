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
    if (header && !header.classList.contains("portal-topbar") && !header.classList.contains("portal-login-header")) {
        const updateHeaderState = () => {
            header.classList.toggle("scrolled", window.scrollY > 20);
        };

        updateHeaderState();
        window.addEventListener("scroll", updateHeaderState, { passive: true });
    }

    /* Hamburger Mobile Navigation Toggle */
    const hamburgerBtn = document.querySelector(".hamburger-menu");
    const navbarEl = document.querySelector(".navbar");
    if (hamburgerBtn && navbarEl) {
        hamburgerBtn.setAttribute("aria-expanded", "false");
        hamburgerBtn.addEventListener("click", () => {
            const isOpen = navbarEl.classList.toggle("nav-open");
            hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
        });

        navbarEl.querySelectorAll(".nav-left a").forEach((link) => {
            link.addEventListener("click", () => {
                navbarEl.classList.remove("nav-open");
                hamburgerBtn.setAttribute("aria-expanded", "false");
            });
        });

        window.addEventListener("resize", () => {
            if (window.innerWidth > 720 && navbarEl.classList.contains("nav-open")) {
                navbarEl.classList.remove("nav-open");
                hamburgerBtn.setAttribute("aria-expanded", "false");
            }
        });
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
            const realCount = slides.length;
            const firstClone = slides[0].cloneNode(true);
            const lastClone = slides[realCount - 1].cloneNode(true);
            slider.appendChild(firstClone);
            slider.insertBefore(lastClone, slides[0]);

            let trackIndex = 1;
            let autoSlideTimer = null;
            let isTransitioning = false;

            const setTrackPosition = (idx, animate = true) => {
                slider.style.transition = animate ? "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
                slider.style.transform = `translateX(-${idx * 100}%)`;
                const realIdx = ((idx - 1) % realCount + realCount) % realCount;
                dots.forEach((dot, i) => {
                    dot.classList.toggle("active", i === realIdx);
                });
            };

            setTrackPosition(trackIndex, false);

            const goToSlide = (nextTrackIdx) => {
                if (isTransitioning) return;
                isTransitioning = true;
                trackIndex = nextTrackIdx;
                setTrackPosition(trackIndex, true);
            };

            slider.addEventListener("transitionend", () => {
                isTransitioning = false;
                if (trackIndex === 0) {
                    trackIndex = realCount;
                    setTrackPosition(trackIndex, false);
                } else if (trackIndex === realCount + 1) {
                    trackIndex = 1;
                    setTrackPosition(trackIndex, false);
                }
            });

            const resetAutoSlide = () => {
                if (autoSlideTimer) clearInterval(autoSlideTimer);
                autoSlideTimer = setInterval(() => goToSlide(trackIndex + 1), 9000);
            };

            resetAutoSlide();

            prevBtn?.addEventListener("click", () => {
                goToSlide(trackIndex - 1);
                resetAutoSlide();
            });
            nextBtn?.addEventListener("click", () => {
                goToSlide(trackIndex + 1);
                resetAutoSlide();
            });

            dots.forEach((dot, i) => {
                dot.addEventListener("click", (e) => {
                    e.preventDefault();
                    goToSlide(i + 1);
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
                    goToSlide(deltaX < 0 ? trackIndex + 1 : trackIndex - 1);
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

    const formatPeso = (amount) => `₱ ${Number(amount || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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
                <div class="drawer-checkout-row">
                    <div class="drawer-pickup-info">
                        <span id="drawer-pickup-label" class="pickup-label">Pickup from:</span>
                        <a href="ordernow.html" id="drawer-branch-link" class="pickup-branch-name">General Trias, Cavite</a>
                    </div>
                    <button type="button" id="drawer-checkout-btn" class="btn-drawer-checkout">Checkout</button>
                </div>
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
        const pickupLabelEl = document.getElementById("drawer-pickup-label");
        const branchLinkEl = document.getElementById("drawer-branch-link");
        if (!listEl || !subtotalEl) return;

        // Sync selected branch & fulfillment mode in the drawer footer
        const savedBranch = localStorage.getItem("fattys_selected_branch") || "General Trias, Cavite";
        const savedMode = localStorage.getItem("fattys_fulfillment") || "pickup";
        if (pickupLabelEl) {
            pickupLabelEl.textContent = savedMode === "delivery" ? "Deliver from:" : "Pickup from:";
        }
        if (branchLinkEl) {
            branchLinkEl.textContent = `Fatty's – ${savedBranch}`;
        }

        const cart = getCart();
        if (cart.length === 0) {
            listEl.innerHTML = `<p class="drawer-empty-msg">Your bag is currently empty. <a href="menu.html">Browse the Menu</a> to add items.</p>`;
            subtotalEl.textContent = formatPeso(0);
            if (checkoutBtn) checkoutBtn.disabled = true;
            return;
        }

        if (checkoutBtn) checkoutBtn.disabled = false;
        let subtotal = 0;

        const itemsHtml = cart.map((item, idx) => {
            const unitPrice = parsePrice(item.price);
            const lineTotal = unitPrice * (item.qty || 1);
            subtotal += lineTotal;
            const thumbSrc = item.img || "assets/menu-items/original-burger.webp";
            const noteHtml = item.note ? `<small class="drawer-item-note">Note: ${item.note}</small>` : "";
            return `
                <div class="drawer-item" data-index="${idx}">
                    <img class="drawer-item-thumb" src="${thumbSrc}" alt="${item.title}">
                    <div class="drawer-item-info">
                        <strong>${item.title}</strong>
                        ${noteHtml}
                    </div>
                    <div class="drawer-qty-pill">
                        <button type="button" class="drawer-qty-minus" aria-label="Decrease quantity">−</button>
                        <span>${item.qty || 1}</span>
                        <button type="button" class="drawer-qty-plus" aria-label="Increase quantity">+</button>
                    </div>
                    <span class="drawer-item-price">${formatPeso(lineTotal)}</span>
                </div>
            `;
        }).join("");

        listEl.innerHTML = `${itemsHtml}<a href="menu.html" class="btn-add-more-items">Add More Items</a>`;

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
        if (document.getElementById("checkout-page")) {
            renderCheckoutSummary();
            closeCartDrawer();
        } else {
            window.location.href = "checkout.html";
        }
    });

    updateCartBadges();

    /* ======================================================================
       5. MENU PAGE: CONTINUOUS SCROLL-SPY FILTER BAR, CLICKABLE CARDS & (+)
       ====================================================================== */
    const PRODUCT_CATALOG = {
        "XL Hot Honey Chicken Sandwich": {
            title: "XL Hot Honey Chicken Sandwich",
            price: "₱ 250.00",
            desc: "XL crispy chicken, pickles, and hot honey glaze.",
            img: "assets/menu-items/chicken-burger.webp",
            category: "burger",
            badges: [{ text: "NEW", isBestSeller: false }],
            allergens: "Ingredients: Buttermilk-fried chicken fillet, brioche bun, dill pickles, sweet-heat hot honey glaze. Allergens: Wheat, dairy, egg, honey."
        },
        "Cheesy Jalapeno Bombs": {
            title: "Cheesy Jalapeno Bombs",
            price: "₱ 120.00",
            desc: "Crispy golden bites filled with rich, creamy cheese and a kick of jalapeño heat.",
            img: "assets/menu-items/cheesy-jalapeno.webp",
            category: "sides",
            badges: [{ text: "NEW", isBestSeller: false }, { text: "BEST SELLER", isBestSeller: true }],
            allergens: "Ingredients: Cheddar & cream cheese blend, diced jalapeños, seasoned crispy breading. Allergens: Dairy, wheat, egg."
        },
        "Mozzarella Sticks": {
            title: "Mozzarella Sticks",
            price: "₱ 150.00",
            desc: "Golden, crispy mozzarella sticks with a deliciously stretchy cheese center, served with rich marinara dipping sauce.",
            img: "assets/menu-items/mozarella-sticks.webp",
            category: "sides",
            badges: [{ text: "NEW", isBestSeller: false }, { text: "BEST SELLER", isBestSeller: true }],
            allergens: "Ingredients: Mozzarella cheese, seasoned Italian breadcrumbs, house marinara sauce. Allergens: Dairy, wheat, egg."
        },
        "Vanilla Milkshake": {
            title: "Vanilla Milkshake",
            price: "₱ 120.00",
            desc: "Thick, creamy classic vanilla bean milkshake blended to smooth diner perfection.",
            img: "assets/menu-items/vanilla-milkshake.webp",
            category: "milkshake",
            badges: [{ text: "NEW", isBestSeller: false }],
            allergens: "Ingredients: Vanilla ice cream base, fresh milk, whipped cream. Allergens: Dairy."
        },
        "Chocolate Milkshake": {
            title: "Chocolate Milkshake",
            price: "₱ 120.00",
            desc: "Rich, velvety chocolate milkshake spun with decadent cocoa and creamy soft-serve.",
            img: "assets/menu-items/choco-milkshake.webp",
            category: "milkshake",
            badges: [{ text: "NEW", isBestSeller: false }],
            allergens: "Ingredients: Chocolate syrup, vanilla ice cream base, fresh milk, whipped cream. Allergens: Dairy, soy."
        },
        "Strawberry Milkshake": {
            title: "Strawberry Milkshake",
            price: "₱ 120.00",
            desc: "Sweet, refreshing strawberry milkshake blended with real berry flavor and creamy vanilla base.",
            img: "assets/menu-items/strawberry-milkshake.webp",
            category: "milkshake",
            badges: [{ text: "NEW", isBestSeller: false }],
            allergens: "Ingredients: Strawberry puree, vanilla ice cream base, fresh milk, whipped cream. Allergens: Dairy."
        },
        "Fatty's Original": {
            title: "Fatty's Original",
            price: "₱ 200.00",
            desc: "Single patty, cheese, onions, pickles, and Fatty's signature love sauce.",
            img: "assets/menu-items/original-burger.webp",
            category: "burger",
            badges: [],
            allergens: "Ingredients: Smashed beef patty, American cheddar cheese, onions, dill pickles, Fatty's Love Sauce, brioche bun. Allergens: Wheat, dairy, egg, soy."
        },
        "Fatty's Bacon Original": {
            title: "Fatty's Bacon Original",
            price: "₱ 260.00",
            desc: "Single patty, bacon, cheese, pickles, onions, and Fatty's signature love sauce.",
            img: "assets/menu-items/bacon-burger.webp",
            category: "burger",
            badges: [{ text: "BEST SELLER", isBestSeller: true }],
            allergens: "Ingredients: Smashed beef patty, smoked bacon strips, American cheddar cheese, onions, dill pickles, Fatty's Love Sauce, brioche bun. Allergens: Wheat, dairy, egg, soy."
        },
        "Fatty's Special": {
            title: "Fatty's Special",
            price: "₱ 280.00",
            desc: "Double patty, double cheese, bacon, onion, pickle, and Fatty's signature love sauce.",
            img: "assets/menu-items/special-burger.webp",
            category: "burger",
            badges: [],
            allergens: "Ingredients: Double smashed beef patties, double American cheddar, smoked bacon, onions, dill pickles, Fatty's Love Sauce, brioche bun. Allergens: Wheat, dairy, egg, soy."
        },
        "Bacon Wrapped Hotdog": {
            title: "Bacon Wrapped Hotdog",
            price: "₱ 200.00",
            desc: "Bacon wrapped hotdog, onions, pickles, Fatty's signature love sauce.",
            img: "assets/menu-items/bacon-hotdog.webp",
            category: "hotdog",
            badges: [],
            allergens: "Ingredients: All-beef frankfurter, smoked bacon wrap, onions, dill pickles, Fatty's Love Sauce, split-top bun. Allergens: Wheat, egg, soy, dairy."
        },
        "Fatty's Nacho Supreme": {
            title: "Fatty's Nacho Supreme",
            price: "₱ 190.00",
            desc: "Nachos, burger bits, bacon bits, cheese sauce, and Fatty's signature love sauce.",
            img: "assets/menu-items/nacho-supreme.webp",
            category: "sides",
            badges: [],
            allergens: "Ingredients: Corn tortilla chips, seasoned beef burger bits, crispy bacon bits, nacho cheese sauce, Fatty's Love Sauce. Allergens: Dairy, egg, soy."
        },
        "Fatty's Fries Supreme": {
            title: "Fatty's Fries Supreme",
            price: "₱ 190.00",
            desc: "Fries, burger bits, bacon bits, cheese sauce, and Fatty's signature love sauce.",
            img: "assets/menu-items/fries-supreme.webp",
            category: "sides",
            badges: [],
            allergens: "Ingredients: Crispy shoestring fries, seasoned beef burger bits, crispy bacon bits, nacho cheese sauce, Fatty's Love Sauce. Allergens: Dairy, egg, soy."
        }
    };

    // Menu hero slider "Try Now" buttons 
    document.querySelectorAll(".shop-button[data-product]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const key = btn.dataset.product;
            const entry = PRODUCT_CATALOG[key];
            if (entry) {
                e.preventDefault();
                localStorage.setItem("fattys_selected_product", JSON.stringify(entry));
                window.location.href = `product-detail.html?item=${encodeURIComponent(entry.title)}`;
            }
        });
    });

    const menuCards = document.querySelectorAll(".menu-item-card");
    const filterButtons = document.querySelectorAll(".category-filter-bar .filter-btn");
    const categoryGroups = document.querySelectorAll(".menu-category-group");

    if (filterButtons.length > 0 && categoryGroups.length > 0) {
        let clickedCategory = null;
        let scrollLockUntil = 0;

        const setActiveFilter = (category, { fromClick = false } = {}) => {
            if (fromClick) {
                clickedCategory = category;
            }
            filterButtons.forEach((btn) => {
                const isMatch = btn.dataset.category === category;
                btn.classList.toggle("active", isMatch);
                btn.classList.toggle("clicked", isMatch && clickedCategory === category);
            });
        };

        //  filter button 
        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                btn.blur();
                const target = document.getElementById(`cat-${btn.dataset.category}`);
                if (target) {
                    scrollLockUntil = Date.now() + 900;
                    setActiveFilter(btn.dataset.category, { fromClick: true });
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            });
        });

        const updateActiveCategoryOnScroll = () => {
            const triggerY = Math.min(280, window.innerHeight * 0.4);
            let currentCategory = null;

            categoryGroups.forEach((group) => {
                const rect = group.getBoundingClientRect();
                if (rect.top <= triggerY) {
                    currentCategory = group.dataset.category;
                }
            });

            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40 && categoryGroups.length > 0) {
                currentCategory = categoryGroups[categoryGroups.length - 1].dataset.category;
            }

            if (Date.now() < scrollLockUntil && clickedCategory) {
                return;
            }

            if (clickedCategory && currentCategory !== clickedCategory) {
                clickedCategory = null;
            }

            setActiveFilter(currentCategory);
        };

        let spyRaf = 0;
        const scheduleCategorySpy = () => {
            if (spyRaf) return;
            spyRaf = requestAnimationFrame(() => {
                spyRaf = 0;
                updateActiveCategoryOnScroll();
            });
        };
        scheduleCategorySpy();
        window.addEventListener("scroll", scheduleCategorySpy, { passive: true });
        document.body.addEventListener("scroll", scheduleCategorySpy, { passive: true });
    }

    const featuredStack = document.querySelector(".featured-cards-stack");
    if (featuredStack) {
        featuredStack.querySelectorAll(".featured-btn-details[data-product]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const entry = PRODUCT_CATALOG[btn.dataset.product];
                if (entry) {
                    localStorage.setItem("fattys_selected_product", JSON.stringify(entry));
                    window.location.href = `product-detail.html?item=${encodeURIComponent(entry.title)}`;
                }
            });
        });

        featuredStack.querySelectorAll(".featured-btn-bag[data-product]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const entry = PRODUCT_CATALOG[btn.dataset.product];
                if (!entry) return;
                if (!localStorage.getItem("fattys_selected_branch")) {
                    alert("Please select a branch location first before adding items to your bag.");
                    window.location.href = "ordernow.html";
                    return;
                }
                const cart = getCart();
                const existing = cart.find((item) => item.title === entry.title);
                if (existing) {
                    existing.qty = (existing.qty || 1) + 1;
                    if (!existing.img && entry.img) existing.img = entry.img;
                } else {
                    cart.push({ title: entry.title, price: entry.price, img: entry.img, qty: 1 });
                }
                saveCart(cart);
                openCartDrawer();
            });
        });
    }

    const menuSearchInput = document.getElementById("menu-search-input");
    if (menuSearchInput && menuCards.length > 0) {
        const displayArea = document.querySelector(".menu-display-area");
        const collapseDoubles = (str) => str.replace(/(.)\1+/g, "$1");
        let emptyNotice = document.getElementById("menu-search-empty");
        if (!emptyNotice && displayArea) {
            emptyNotice = document.createElement("p");
            emptyNotice.id = "menu-search-empty";
            emptyNotice.className = "menu-search-empty";
            emptyNotice.textContent = "No menu items matched your search.";
            emptyNotice.hidden = true;
            displayArea.appendChild(emptyNotice);
        }

        menuSearchInput.addEventListener("input", () => {
            const q = menuSearchInput.value.trim().toLowerCase();
            const qNorm = collapseDoubles(q);
            let totalVisible = 0;

            categoryGroups.forEach((group) => {
                let visibleCount = 0;
                const grid = group.querySelector(".menu-cards-grid");
                group.querySelectorAll(".menu-item-card").forEach((card) => {
                    const title = card.querySelector(".dish-title")?.textContent.toLowerCase() || "";
                    const desc = card.querySelector(".dish-desc")?.textContent.toLowerCase() || "";
                    const matches = !q
                        || title.includes(q)
                        || desc.includes(q)
                        || collapseDoubles(title).includes(qNorm)
                        || collapseDoubles(desc).includes(qNorm);
                    card.style.display = matches ? "" : "none";
                    if (matches) {
                        visibleCount += 1;
                        totalVisible += 1;
                    }
                });

                if (group.id === "cat-whats-new") {
                    group.style.display = "";
                    if (grid) grid.style.display = visibleCount > 0 || !q ? "" : "none";
                } else {
                    group.style.display = visibleCount > 0 || !q ? "" : "none";
                }
            });

            if (emptyNotice) {
                emptyNotice.hidden = !q || totalVisible > 0;
            }
        });
    }

    if (menuCards.length > 0) {
        const menuOverrides = (() => {
            try { return JSON.parse(localStorage.getItem("fattys_public_menu_overrides") || "{}"); }
            catch { return {}; }
        })();

        menuCards.forEach((card) => {
            const title = card.querySelector(".dish-title")?.textContent.trim() || "Menu Item";
            const override = menuOverrides[title];
            const priceEl = card.querySelector(".dish-price");
            if (override) {
                if (typeof override.price === "number" && override.price > 0 && priceEl) {
                    priceEl.textContent = formatPeso(override.price);
                }
                if (override.available === false) {
                    card.classList.add("is-unavailable");
                    if (!card.querySelector(".unavailable-badge")) {
                        const badge = document.createElement("span");
                        badge.className = "unavailable-badge";
                        badge.textContent = "UNAVAILABLE";
                        card.appendChild(badge);
                    }
                }
            }

            const price = priceEl?.textContent.trim() || "₱ 000.00";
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
                if (card.classList.contains("is-unavailable")) {
                    alert(`${title} is currently unavailable.`);
                    return;
                }
                if (!localStorage.getItem("fattys_selected_branch")) {
                    alert("Please select a branch location first before adding items to your bag.");
                    window.location.href = "ordernow.html";
                    return;
                }
                const cart = getCart();
                const existing = cart.find((item) => item.title === title);
                if (existing) {
                    existing.qty = (existing.qty || 1) + 1;
                    if (!existing.img && img) existing.img = img;
                } else {
                    cart.push({ title, price, img, qty: 1 });
                }
                saveCart(cart);
                openCartDrawer();
            });

            // Clicking anywhere else on the card opens product-detail.html
            card.addEventListener("click", () => {
                const catalogEntry = PRODUCT_CATALOG[title];
                const payload = catalogEntry || { title, price, desc, img, category, badges };
                localStorage.setItem("fattys_selected_product", JSON.stringify(payload));
                window.location.href = `product-detail.html?item=${encodeURIComponent(title)}`;
            });
        });
    }

    /* ======================================================================
       6. PRODUCT DETAIL PAGE: LOAD ITEM, QUANTITY STEPPER & ADD TO CART
       ====================================================================== */
    const detailPage = document.getElementById("product-detail-page");
    if (detailPage) {
        let product = PRODUCT_CATALOG["Fatty's Original"];

        const itemParam = new URLSearchParams(window.location.search).get("item");
        if (itemParam && PRODUCT_CATALOG[itemParam]) {
            product = PRODUCT_CATALOG[itemParam];
        } else {
            try {
                const saved = JSON.parse(localStorage.getItem("fattys_selected_product") || "null");
                if (saved && saved.title) {
                    product = PRODUCT_CATALOG[saved.title] || saved;
                }
            } catch {
            }
        }

        let isProductAvailable = true;
        let overriddenPrice = null;
        try {
            const menuOv = JSON.parse(localStorage.getItem("fattys_public_menu_overrides") || "{}");
            const ov = menuOv[product.title];
            if (ov) {
                if (typeof ov.price === "number" && ov.price > 0) overriddenPrice = ov.price;
                if (ov.available === false) isProductAvailable = false;
            }
        } catch {
        }

        const unitPrice = overriddenPrice || parsePrice(product.price) || 200;
        let qty = 1;

        const addBtnEl = document.getElementById("detail-add-btn");
        if (!isProductAvailable && addBtnEl) {
            addBtnEl.disabled = true;
            addBtnEl.textContent = "CURRENTLY UNAVAILABLE";
            addBtnEl.style.opacity = "0.5";
            addBtnEl.style.cursor = "not-allowed";
        }

        const imgEl = document.getElementById("detail-img");
        const titleEl = document.getElementById("detail-title");
        const priceEl = document.getElementById("detail-price");
        const descEl = document.getElementById("detail-desc");
        const allergensEl = document.getElementById("detail-allergens");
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
        if (allergensEl && product.allergens) allergensEl.textContent = product.allergens;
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
            if (!localStorage.getItem("fattys_selected_branch")) {
                alert("Please select a branch location first before adding items to your bag.");
                window.location.href = "ordernow.html";
                return;
            }
            const detailNotesEl = document.getElementById("detail-notes");
            const note = detailNotesEl ? detailNotesEl.value.trim() : "";
            const cart = getCart();
            const existing = cart.find((item) => item.title === product.title && (item.note || "") === note);
            if (existing) {
                existing.qty = (existing.qty || 1) + qty;
                if (!existing.img && product.img) existing.img = product.img;
            } else {
                cart.push({ title: product.title, price: formatPeso(unitPrice), img: product.img, note, qty });
            }

            if (includeFriesCombo) {
                const comboTitle = "Fatty's French Fries (Combo)";
                const existingCombo = cart.find((item) => item.title === comboTitle);
                if (existingCombo) {
                    existingCombo.qty = (existingCombo.qty || 1) + qty;
                } else {
                    cart.push({ title: comboTitle, price: "₱ 30.00", img: "assets/menu-items/fries-supreme.webp", qty });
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

    // Leaflet map 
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

                // Gently center map on the clicked branch while showing confirmation
                const branchId = card.dataset.branch;
                const lat = parseFloat(card.dataset.lat);
                const lng = parseFloat(card.dataset.lng);
                if (leafletMap && !isNaN(lat) && !isNaN(lng)) {
                    leafletMap.panTo([lat, lng], { animate: true, duration: 0.45 });
                    branchMarkers[branchId]?.openPopup();
                }

                // Show branch change confirmation 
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

                const branchName = pendingBranchCard.querySelector(".branch-name")?.textContent.trim() || "General Trias, Cavite";
                localStorage.setItem("fattys_selected_branch", branchName);
                pendingBranchCard = null;

                if (selectorView && confirmView) {
                    confirmView.hidden = true;
                    selectorView.hidden = false;
                }

                // Show clear confirmation message and smoothly fade to menu.html
                let banner = selectorView?.querySelector(".branch-redirect-banner");
                if (!banner && selectorView) {
                    banner = document.createElement("div");
                    banner.className = "branch-redirect-banner";
                    selectorView.appendChild(banner);
                }
                if (banner) {
                    banner.textContent = `Pickup store set to Fatty's – ${branchName}. Taking you to the menu...`;
                }

                const orderPageEl = document.getElementById("order-page");
                setTimeout(() => {
                    orderPageEl?.classList.add("is-transitioning");
                }, 550);
                setTimeout(() => {
                    window.location.href = "menu.html";
                }, 950);
                return;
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
            localStorage.setItem("fattys_fulfillment", btn.dataset.mode || "pickup");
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

    // Checkout summary & reveal #checkout when navigated from basket Checkout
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
            const noteText = item.note ? ` (${item.note})` : "";
            return `
                <div class="total-row">
                    <span>${item.title}${noteText} × ${item.qty || 1}</span>
                    <span>${formatPeso(lineTotal)}</span>
                </div>
            `;
        }).join("");

        subtotalEl.textContent = formatPeso(subtotal);
        totalEl.textContent = formatPeso(subtotal);
    }

    const checkoutSection = document.getElementById("checkout");
    if (checkoutSection) {
        const branchNameEl = document.getElementById("checkout-branch-name");
        const selectedBranch = localStorage.getItem("fattys_selected_branch") || "General Trias, Cavite";
        if (branchNameEl) {
            branchNameEl.textContent = `Fatty's – ${selectedBranch}`;
        }

        checkoutSection.hidden = false;
        renderCheckoutSummary();

        const checkoutForm = document.getElementById("checkout-form");
        const confirmBox = document.getElementById("order-confirmation-box");
        const orderNumEl = document.getElementById("generated-order-number");
        const orderDetailsEl = document.getElementById("order-confirm-details");

        const nameInput = document.getElementById("customer-name");
        const phoneInput = document.getElementById("customer-phone");
        const emailInput = document.getElementById("customer-email");
        const nameErrEl = document.getElementById("error-customer-name");
        const phoneErrEl = document.getElementById("error-customer-phone");
        const emailErrEl = document.getElementById("error-customer-email");

        const fullNameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)+$/;
        const phoneRegex = /^\d{10,11}$/;
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/i;

        const setFieldError = (input, errEl, message) => {
            if (errEl) errEl.textContent = message;
            if (input) input.classList.toggle("input-invalid", Boolean(message));
            return !message;
        };

        const validateFullName = () => {
            const val = nameInput?.value.trim() || "";
            if (!val) return setFieldError(nameInput, nameErrEl, "Full name is required.");
            if (/\d/.test(val)) return setFieldError(nameInput, nameErrEl, "Full name must contain letters only (no numbers).");
            if (val.length < 5 || !fullNameRegex.test(val)) {
                return setFieldError(nameInput, nameErrEl, "Please enter your full name (first and last name, letters only, min. 5 characters).");
            }
            return setFieldError(nameInput, nameErrEl, "");
        };

        const validatePhone = () => {
            const val = phoneInput?.value.trim() || "";
            if (!val) return setFieldError(phoneInput, phoneErrEl, "Contact number is required.");
            if (/[^\d]/.test(val)) return setFieldError(phoneInput, phoneErrEl, "Contact number must contain numbers only (no letters or symbols).");
            if (!phoneRegex.test(val)) return setFieldError(phoneInput, phoneErrEl, "Please enter a valid 10- to 11-digit contact number.");
            return setFieldError(phoneInput, phoneErrEl, "");
        };

        const validateEmail = () => {
            const val = emailInput?.value.trim() || "";
            if (!val) return setFieldError(emailInput, emailErrEl, "Email address is required.");
            if (!emailRegex.test(val)) {
                return setFieldError(emailInput, emailErrEl, "Please enter a valid email with @ and .com (e.g., name@example.com).");
            }
            return setFieldError(emailInput, emailErrEl, "");
        };

        nameInput?.addEventListener("input", validateFullName);
        phoneInput?.addEventListener("input", validatePhone);
        emailInput?.addEventListener("input", validateEmail);

        // Store hours validation for Pickup Time
        const pickupTimeInput = document.getElementById("pickup-time");
        const pickupHoursHint = document.getElementById("pickup-hours-hint");
        const pickupTimeErrEl = document.getElementById("error-pickup-time");
        const getBranchHoursForToday = () => {
            const day = new Date().getDay(); // 0=Sun .. 6=Sat
            const isGenTri = selectedBranch.toLowerCase().includes("general trias") || selectedBranch.toLowerCase().includes("cavite");
            if (isGenTri) {
                const genTriHint = "Store hours (Maple Grove, General Trias, Cavite): Mon–Sun, 4:00 PM – 11:00 PM (Except Tuesdays)";
                if (day === 2) {
                    return { closed: true, min: "", max: "", hint: "Maple Grove, General Trias, Cavite is closed on Tuesdays (Open Mon–Sun, 4:00 PM – 11:00 PM except Tuesdays)." };
                }
                return { closed: false, min: "16:00", max: "23:00", hint: genTriHint };
            }
            // Ayala Malls Arca South, Taguig
            const arcaFullHint = "Store hours (Arca South): Mon–Thu, 10:00 AM – 9:00 PM | Fri–Sun, 10:00 AM – 10:00 PM";
            if (day >= 1 && day <= 4) {
                return { closed: false, min: "10:00", max: "21:00", hint: arcaFullHint };
            }
            return { closed: false, min: "10:00", max: "22:00", hint: arcaFullHint };
        };

        const branchHours = getBranchHoursForToday();
        if (pickupHoursHint) pickupHoursHint.textContent = branchHours.hint;
        if (pickupTimeInput && !branchHours.closed) {
            pickupTimeInput.min = branchHours.min;
            pickupTimeInput.max = branchHours.max;
        }

        const validatePickupTime = () => {
            if (branchHours.closed) {
                return setFieldError(pickupTimeInput, pickupTimeErrEl, branchHours.hint);
            }
            const val = pickupTimeInput?.value || "";
            if (!val) return setFieldError(pickupTimeInput, pickupTimeErrEl, "Please select a pickup time within store hours.");
            if (val < branchHours.min || val > branchHours.max) {
                return setFieldError(pickupTimeInput, pickupTimeErrEl, `Selected time is outside store hours (${branchHours.hint}).`);
            }
            return setFieldError(pickupTimeInput, pickupTimeErrEl, "");
        };
        pickupTimeInput?.addEventListener("input", validatePickupTime);

        // Payment confirmation toggle (E-Wallet proof upload vs Credit/Debit Card)
        const ewalletBox = document.getElementById("ewallet-proof-box");
        const cardBox = document.getElementById("card-confirm-box");
        const refNumInput = document.getElementById("payment-ref-number");
        const proofFileInput = document.getElementById("payment-proof-file");
        const proofFilenameEl = document.getElementById("payment-proof-filename");
        const proofPreviewEl = document.getElementById("payment-proof-preview");
        const proofErrEl = document.getElementById("error-payment-proof");
        const cardBrandEl = document.getElementById("card-brand");
        const cardLast4El = document.getElementById("card-last4");
        const cardCheckEl = document.getElementById("card-confirm-check");
        const cardErrEl = document.getElementById("error-card-confirm");
        let uploadedProofDataUrl = "";

        const syncPaymentPanels = () => {
            const selectedMethod = checkoutForm?.querySelector('input[name="paymentMethod"]:checked')?.value || "GCash / Maya / QRPh";
            const isCard = selectedMethod.toLowerCase().includes("card");
            if (ewalletBox) ewalletBox.hidden = isCard;
            if (cardBox) cardBox.hidden = !isCard;
            if (proofErrEl) proofErrEl.textContent = "";
            if (cardErrEl) cardErrEl.textContent = "";
        };

        checkoutForm?.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
            radio.addEventListener("change", syncPaymentPanels);
        });
        syncPaymentPanels();

        proofFileInput?.addEventListener("change", () => {
            const file = proofFileInput.files?.[0];
            if (!file) return;
            if (proofFilenameEl) proofFilenameEl.textContent = file.name;
            const reader = new FileReader();
            reader.onload = () => {
                uploadedProofDataUrl = typeof reader.result === "string" ? reader.result : "";
                if (proofPreviewEl && uploadedProofDataUrl) {
                    proofPreviewEl.src = uploadedProofDataUrl;
                    proofPreviewEl.hidden = false;
                }
                if (proofErrEl) proofErrEl.textContent = "";
            };
            reader.readAsDataURL(file);
        });

        const validatePaymentConfirmation = () => {
            const selectedMethod = checkoutForm?.querySelector('input[name="paymentMethod"]:checked')?.value || "GCash / Maya / QRPh";
            const isCard = selectedMethod.toLowerCase().includes("card");
            if (isCard) {
                const last4 = (cardLast4El?.value || "").trim();
                if (last4 && !/^\d{4}$/.test(last4)) {
                    if (cardErrEl) cardErrEl.textContent = "Last 4 digits must be 4 numbers.";
                    return false;
                }
                if (!cardCheckEl?.checked) {
                    if (cardErrEl) cardErrEl.textContent = "Please check the confirmation box for your card payment.";
                    return false;
                }
                if (cardErrEl) cardErrEl.textContent = "";
                return true;
            }
            const ref = (refNumInput?.value || "").trim();
            if (!ref) {
                if (proofErrEl) proofErrEl.textContent = "Please enter your payment reference number.";
                return false;
            }
            if (!uploadedProofDataUrl && (!proofFileInput?.files || proofFileInput.files.length === 0)) {
                if (proofErrEl) proofErrEl.textContent = "Please upload a screenshot of your payment confirmation.";
                return false;
            }
            if (proofErrEl) proofErrEl.textContent = "";
            return true;
        };

        const confirmModal = document.getElementById("confirm-order-modal");
        const cancelModalBtn = document.getElementById("cancel-place-order");
        const confirmModalBtn = document.getElementById("confirm-place-order");

        const finalizeOrderSubmission = () => {
            const orderNum = `FAD-${Math.floor(1000 + Math.random() * 9000)}`;
            const pickupTime = document.getElementById("pickup-time")?.value || "";
            const payment = checkoutForm.querySelector('input[name="paymentMethod"]:checked')?.value || "GCash / Maya / QRPh";
            const branch = localStorage.getItem("fattys_selected_branch") || "General Trias, Cavite";
            const isCard = payment.toLowerCase().includes("card");
            const proofSummary = isCard
                ? `${cardBrandEl?.value || "Card"}${cardLast4El?.value ? ` (•••• ${cardLast4El.value.trim()})` : ""}`
                : `Ref: ${(refNumInput?.value || "").trim()}`;

            if (orderNumEl) orderNumEl.textContent = orderNum;
            if (orderDetailsEl) {
                orderDetailsEl.innerHTML = `
                    <span><strong>Branch:</strong> Fatty's – ${branch}</span>
                    <span><strong>Pickup Time:</strong> ${pickupTime}</span>
                    <span><strong>Payment:</strong> ${payment} (${proofSummary})</span>
                `;
            }

            // Save customer order to shared localStorage for Admin Portal
            try {
                const custOrders = JSON.parse(localStorage.getItem("fattys_customer_orders") || "[]");
                const todayISO = new Date().toISOString().slice(0, 10);
                custOrders.unshift({
                    id: `#${orderNum}`,
                    customer: nameInput?.value.trim() || "Guest Customer",
                    branch,
                    fulfillment: "Pickup",
                    payment,
                    proofSummary,
                    proofImg: isCard ? "" : uploadedProofDataUrl,
                    total: document.getElementById("cart-total")?.textContent.trim() || "₱ 0.00",
                    status: "pending",
                    dateISO: todayISO
                });
                localStorage.setItem("fattys_customer_orders", JSON.stringify(custOrders));
            } catch {
            }

            checkoutForm.hidden = true;
            if (confirmBox) confirmBox.hidden = false;

            const cartItemsForDb = getCart().map((item) => ({
                title: item.title,
                qty: item.qty || 1,
                unit_price: parsePrice(item.price)
            }));

            fetch("http://localhost:3000/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customer_name: nameInput?.value.trim() || "Guest Customer",
                    customer_phone: phoneInput?.value.trim() || "09170000000",
                    customer_email: emailInput?.value.trim() || "guest@example.com",
                    branch_name: branch,
                    pickup_time: pickupTime,
                    payment_method: payment,
                    payment_reference: proofSummary,
                    items: cartItemsForDb
                })
            }).catch((err) => console.error("Order DB sync error:", err));

            // Clear cart in storage & drawer without wiping the submitted order summary on screen
            localStorage.setItem("fattys_cart", JSON.stringify([]));
            updateCartBadges();
            renderCartDrawer();
        };

        checkoutForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const isNameOk = validateFullName();
            const isPhoneOk = validatePhone();
            const isEmailOk = validateEmail();
            const isTimeOk = validatePickupTime();
            const isPayOk = validatePaymentConfirmation();
            if (!isNameOk || !isPhoneOk || !isEmailOk || !isTimeOk || !isPayOk) return;

            if (confirmModal) {
                confirmModal.hidden = false;
            } else {
                finalizeOrderSubmission();
            }
        });

        cancelModalBtn?.addEventListener("click", () => {
            if (confirmModal) confirmModal.hidden = true;
        });

        confirmModal?.addEventListener("click", (e) => {
            if (e.target === confirmModal) confirmModal.hidden = true;
        });

        confirmModalBtn?.addEventListener("click", () => {
            if (confirmModal) confirmModal.hidden = true;
            finalizeOrderSubmission();
        });
    }

    /* ======================================================================
       8. HOME FEATURED ITEMS CAROUSEL (Cycles cards & updates description)
       ====================================================================== */
    const featuredSection = document.getElementById("featured-items");
    if (featuredSection) {
        const prevFeaturedBtn = document.getElementById("prev-btn");
        const nextFeaturedBtn = document.getElementById("next-btn");
        const prevCard = featuredSection.querySelector(".carousel-card.prev");
        const activeCard = featuredSection.querySelector(".carousel-card.active");
        const nextCard = featuredSection.querySelector(".carousel-card.next");
        const infoBox = featuredSection.querySelector(".featured-info-box");
        const prevImg = prevCard?.querySelector("img");
        const activeImg = activeCard?.querySelector("img");
        const nextImg = nextCard?.querySelector("img");
        const titleEl = featuredSection.querySelector(".featured-item-title");
        const descEl = featuredSection.querySelector(".featured-item-desc");

        const featuredItems = [
            {
                title: "Mozzarella Sticks",
                desc: "Golden, crispy mozzarella sticks with a stretchy cheese center, served with our signature marinara dipping sauce.",
                img: "assets/menu-items/mozarella-sticks.webp"
            },
            {
                title: "XL Hot Honey Chicken Sandwich",
                desc: "Crunchy buttermilk-fried chicken fillet glazed in our signature sweet-heat hot honey sauce, topped with tangy dill pickles on a toasted brioche bun.",
                img: "assets/menu-items/chicken-burger.webp"
            },
            {
                title: "Fatty's Fries Supreme",
                desc: "Crispy golden fries loaded with smashed burger bits, smoky bacon, warm cheese sauce, and Fatty's signature Love Sauce.",
                img: "assets/menu-items/fries-supreme.webp"
            }
        ];

        let activeIdx = 1; // Starts on XL Hot Honey Chix

        const triggerCartoonPop = (direction) => {
            const tiltClass = direction === "next" ? "pop-next" : "pop-prev";
            [prevCard, activeCard, nextCard, infoBox].forEach((el) => {
                if (!el) return;
                el.classList.remove("pop-next", "pop-prev");
                void el.offsetWidth; // Restart CSS keyframe animation
                el.classList.add(tiltClass);
            });
        };

        const renderFeatured = (direction = "next") => {
            const total = featuredItems.length;
            const prevItem = featuredItems[(activeIdx - 1 + total) % total];
            const activeItem = featuredItems[activeIdx];
            const nextItem = featuredItems[(activeIdx + 1) % total];

            if (prevImg) { prevImg.src = prevItem.img; prevImg.alt = prevItem.title; }
            if (activeImg) { activeImg.src = activeItem.img; activeImg.alt = activeItem.title; }
            if (nextImg) { nextImg.src = nextItem.img; nextImg.alt = nextItem.title; }
            if (titleEl) titleEl.textContent = activeItem.title;
            if (descEl) descEl.textContent = activeItem.desc;
            triggerCartoonPop(direction);
        };

        prevFeaturedBtn?.addEventListener("click", () => {
            activeIdx = (activeIdx - 1 + featuredItems.length) % featuredItems.length;
            renderFeatured("prev");
        });

        nextFeaturedBtn?.addEventListener("click", () => {
            activeIdx = (activeIdx + 1) % featuredItems.length;
            renderFeatured("next");
        });
    }

    /* ======================================================================
       8b. CUSTOMER LOVE INFINITE MARQUEE (Duplicates cards for seamless loop)
       ====================================================================== */
    const feedbackTrack = document.getElementById("feedback-track");
    if (feedbackTrack && !feedbackTrack.dataset.cloned) {
        feedbackTrack.dataset.cloned = "true";
        feedbackTrack.innerHTML += feedbackTrack.innerHTML;
    }

    /* ======================================================================
       9. PORTAL LOGIN (portal-login.html)
       ====================================================================== */
    const portalLoginForm = document.getElementById("portal-login-form");
    if (portalLoginForm) {
        const loginEmailEl = document.getElementById("login-email");
        const loginPassEl = document.getElementById("login-password");
        const loginErrEl = document.getElementById("portal-login-error");
        const forgotLink = document.getElementById("forgot-password-link");

        document.querySelectorAll(".btn-demo-fill").forEach((btn) => {
            btn.addEventListener("click", () => {
                if (loginEmailEl) loginEmailEl.value = btn.dataset.email || "";
                if (loginPassEl) loginPassEl.value = btn.dataset.pass || "";
                if (loginErrEl) loginErrEl.textContent = "";
            });
        });

        const REGISTERED_PORTAL_ACCOUNTS = {
            "admin@fattysdiner.ph": "admin",
            "franchisee@fattysdiner.ph": "franchisee",
            "taguig@fattysdiner.ph": "franchisee",
            "gentri@fattysdiner.ph": "franchisee"
        };

        portalLoginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = loginEmailEl?.value.trim().toLowerCase() || "";
            const password = loginPassEl?.value || "";

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                if (loginErrEl) loginErrEl.textContent = "Please enter a valid email address.";
                return;
            }

            try {
                const res = await fetch("http://localhost:3000/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();

                if (!res.ok) {
                    if (loginErrEl) loginErrEl.textContent = data.error || "Invalid login credentials.";
                    return;
                }

                if (loginErrEl) loginErrEl.textContent = "";
                localStorage.setItem("fattys_portal_user", JSON.stringify(data.user));
                window.location.href = data.user.role === "admin" ? "admin-portal.html" : "franchisee-portal.html";
            } catch (err) {
                if (loginErrEl) loginErrEl.textContent = "Cannot connect to backend server (is node server.js running?).";
            }
        });

        forgotLink?.addEventListener("click", (e) => {
            e.preventDefault();
            if (loginErrEl) {
                loginErrEl.style.color = "var(--charcoal)";
                loginErrEl.textContent = "Please contact Fatty's Head Office to reset your portal password.";
            }
        });
    }

    /* ======================================================================
       10. FRANCHISEE & ADMIN PORTALS (Tabs, Popovers, Steppers, Filters)
       ====================================================================== */
    const portalLayout = document.querySelector(".portal-layout");
    if (portalLayout) {
        // 10a. Sidebar Tab Switching
        const navLinks = portalLayout.querySelectorAll(".portal-nav-link[data-tab]");
        const tabPanels = portalLayout.querySelectorAll(".portal-tab-panel");
        const sidebarEl = portalLayout.querySelector(".portal-sidebar");
        const hamburgerBtn = portalLayout.querySelector(".portal-hamburger-btn");
        let sidebarBackdrop = document.querySelector(".portal-sidebar-backdrop");

        if (sidebarEl && hamburgerBtn) {
            if (!sidebarBackdrop) {
                sidebarBackdrop = document.createElement("div");
                sidebarBackdrop.className = "portal-sidebar-backdrop";
                sidebarBackdrop.hidden = true;
                document.body.appendChild(sidebarBackdrop);
            }
            const setSidebarOpen = (open) => {
                sidebarEl.classList.toggle("open", open);
                sidebarBackdrop.hidden = !open;
                hamburgerBtn.setAttribute("aria-expanded", String(open));
            };
            hamburgerBtn.addEventListener("click", () => {
                setSidebarOpen(!sidebarEl.classList.contains("open"));
            });
            sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
            navLinks.forEach((lnk) => {
                lnk.addEventListener("click", () => setSidebarOpen(false));
            });
        }

        const activateTab = (tabId) => {
            navLinks.forEach((lnk) => {
                lnk.classList.toggle("active", lnk.dataset.tab === tabId);
            });
            tabPanels.forEach((panel) => {
                const match = panel.id === `tab-${tabId}` || panel.id === `tab-admin-${tabId}`;
                panel.classList.toggle("active", match);
            });
        };

        navLinks.forEach((lnk) => {
            lnk.addEventListener("click", (e) => {
                e.preventDefault();
                if (lnk.dataset.tab) activateTab(lnk.dataset.tab);
            });
        });

        portalLayout.querySelectorAll(".btn-place-supply-order").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                activateTab("order-supplies");
            });
        });

        // 10b. Subtab Switching (Admin Portal)
        portalLayout.querySelectorAll(".subtab-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const parent = btn.closest(".portal-tab-panel");
                if (!parent) return;
                parent.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");
                const targetId = btn.dataset.subtab;
                parent.querySelectorAll(".subtab-panel").forEach((p) => {
                    p.classList.toggle("active", p.id === `subtab-${targetId}`);
                });
            });
        });

        // 10c. Topbar Search, Full-Screen Deletable Notifications & Right-Side Account Profile Drawer
        const topbarActions = portalLayout.querySelector(".topbar-actions");
        if (topbarActions) {
            const savedUser = (() => {
                try { return JSON.parse(localStorage.getItem("fattys_portal_user") || "null"); }
                catch { return null; }
            })();
            const isAdmin = Boolean(document.getElementById("tab-admin-dashboard"));

            const backdrop = document.createElement("div");
            backdrop.className = "portal-drawer-backdrop";
            backdrop.hidden = true;
            document.body.appendChild(backdrop);

            const profileDrawer = document.createElement("aside");
            profileDrawer.className = "portal-profile-drawer";
            profileDrawer.setAttribute("aria-label", "Account Profile");
            const email = savedUser?.email || (isAdmin ? "admin@fattys.com" : "franchisee@fattys.com");
            const roleLabel = isAdmin ? "Head Office Admin" : "Franchisee (Taguig Branch)";
            profileDrawer.innerHTML = `
                <div class="profile-drawer-header">
                    <h3 class="profile-drawer-title">Account Profile</h3>
                    <button type="button" class="drawer-close-btn" aria-label="Close Account Profile">&times;</button>
                </div>
                <ul class="profile-info-list">
                    <li>
                        <span class="profile-info-label">Name</span>
                        <span class="profile-info-value">Juan Dela Cruz</span>
                    </li>
                    <li>
                        <span class="profile-info-label">Email</span>
                        <span class="profile-info-value">${email}</span>
                    </li>
                    <li>
                        <span class="profile-info-label">Role</span>
                        <span class="profile-info-value">${roleLabel}</span>
                    </li>
                    <li>
                        <span class="profile-info-label">Status</span>
                        <span class="profile-info-value">Active</span>
                    </li>
                </ul>
            `;
            document.body.appendChild(profileDrawer);

            const notifPopover = document.createElement("div");
            notifPopover.className = "portal-popover";
            notifPopover.hidden = true;
            topbarActions.appendChild(notifPopover);

            const NOTIF_KEY = "fattys_portal_notifications";
            const defaultNotifs = [
                { id: "n1", text: "<strong>#SO-0001</strong> is currently <em>Pending</em> review." },
                { id: "n2", text: "<strong>#SO-0003</strong> has been <em>Approved</em> for dispatch." },
                { id: "n3", text: "Commissary inventory and price list synced." }
            ];
            const getNotifs = () => {
                try {
                    const stored = localStorage.getItem(NOTIF_KEY);
                    return stored ? JSON.parse(stored) : defaultNotifs;
                } catch { return defaultNotifs; }
            };
            const renderNotifs = () => {
                const items = getNotifs();
                notifPopover.innerHTML = `
                    <div class="portal-popover-header">
                        <h4>Portal Alerts</h4>
                        <button type="button" class="btn-clear-alerts" id="clear-portal-alerts">CLEAR</button>
                    </div>
                    <ul>
                        ${items.length === 0
                            ? `<li class="notif-empty-item"><span>No unread alerts right now.</span></li>`
                            : items.map((n) => `
                                <li class="notif-popover-item" data-notif-id="${n.id}">
                                    <span>${n.text}</span>
                                    <button type="button" class="notif-delete-btn" aria-label="Delete notification" title="Delete notification">
                                        <i class="fa-solid fa-trash" aria-hidden="true"></i>
                                    </button>
                                </li>
                            `).join("")}
                    </ul>
                `;
                notifPopover.querySelector("#clear-portal-alerts")?.addEventListener("click", (e) => {
                    e.stopPropagation();
                    try { localStorage.setItem(NOTIF_KEY, "[]"); } catch {}
                    renderNotifs();
                });
            };

            const closeProfileDrawer = () => {
                profileDrawer.classList.remove("open");
                backdrop.hidden = true;
            };

            topbarActions.querySelector('[aria-label="Account Profile"]')?.addEventListener("click", () => {
                notifPopover.hidden = true;
                profileDrawer.classList.add("open");
                backdrop.hidden = false;
            });

            profileDrawer.querySelector(".drawer-close-btn")?.addEventListener("click", closeProfileDrawer);
            backdrop.addEventListener("click", closeProfileDrawer);

            topbarActions.querySelector('[aria-label="Notifications"]')?.addEventListener("click", (e) => {
                e.stopPropagation();
                closeProfileDrawer();
                if (!notifPopover.hidden) {
                    notifPopover.hidden = true;
                    return;
                }
                renderNotifs();
                notifPopover.hidden = false;
            });

            notifPopover.addEventListener("click", (e) => {
                e.stopPropagation();
                const delBtn = e.target.closest(".notif-delete-btn");
                if (delBtn) {
                    const li = delBtn.closest(".notif-popover-item");
                    const id = li?.dataset.notifId;
                    const updated = getNotifs().filter((n) => n.id !== id);
                    localStorage.setItem(NOTIF_KEY, JSON.stringify(updated));
                    renderNotifs();
                }
            });

            document.addEventListener("click", (e) => {
                if (!topbarActions.contains(e.target)) notifPopover.hidden = true;
            });

            topbarActions.querySelector('[aria-label="Search"]')?.addEventListener("click", () => {
                closeProfileDrawer();
                notifPopover.hidden = true;
                const activeSearch = portalLayout.querySelector(".portal-tab-panel.active input[type='search']");
                if (activeSearch) {
                    activeSearch.focus();
                } else {
                    activateTab(isAdmin ? "supply-orders" : "order-supplies");
                    setTimeout(() => portalLayout.querySelector(".portal-tab-panel.active input[type='search']")?.focus(), 50);
                }
            });
        }

        // 10d. Expandable Receipts & Packing Slips
        portalLayout.addEventListener("click", (e) => {
            const expandBtn = e.target.closest(".btn-expand-receipt, .btn-expand-packing-slip");
            if (expandBtn) {
                const row = expandBtn.closest("tr");
                const detailRow = row?.nextElementSibling;
                if (detailRow && (detailRow.classList.contains("receipt-detail-row") || detailRow.classList.contains("packing-slip-row"))) {
                    const isOpen = detailRow.classList.toggle("open");
                    expandBtn.setAttribute("aria-expanded", String(isOpen));
                }
            }
        });

        // 10e. Status & Fulfillment Filter Tabs (Supply Orders + Customer Orders Pickup/Delivery)
        portalLayout.querySelectorAll(".status-filter-tabs").forEach((tabBar) => {
            tabBar.addEventListener("click", (e) => {
                const statusBtn = e.target.closest(".status-tab[data-status]");
                const fulfillBtn = e.target.closest(".status-tab[data-fulfillment]");
                const btn = statusBtn || fulfillBtn;
                if (!btn) return;

                tabBar.querySelectorAll(".status-tab").forEach((b) => {
                    b.classList.toggle("active", b === btn);
                    b.setAttribute("aria-selected", String(b === btn));
                });

                const section = tabBar.closest(".portal-tab-panel");
                if (statusBtn) {
                    if (section?.id === "tab-supply-orders") {
                        applySupplyOrderFilters();
                    } else {
                        const filter = statusBtn.dataset.status;
                        section?.querySelectorAll("tbody tr.order-row").forEach((row) => {
                            const show = filter === "all" || row.dataset.status === filter;
                            row.style.display = show ? "" : "none";
                            const next = row.nextElementSibling;
                            if (next && (next.classList.contains("receipt-detail-row") || next.classList.contains("packing-slip-row"))) {
                                if (!show) next.classList.remove("open");
                            }
                        });
                    }
                } else if (fulfillBtn) {
                    applyCustomerOrderFilters();
                }
            });
        });

        function applySupplyOrderFilters() {
            const supplySection = document.getElementById("tab-supply-orders");
            if (!supplySection) return;
            const activeStatus = supplySection.querySelector(".status-tab[data-status].active")?.dataset.status || "all";
            const dateVal = document.getElementById("supply-date-filter")?.value || "";

            supplySection.querySelectorAll("tbody tr.order-row").forEach((row) => {
                const matchStatus = activeStatus === "all" || row.dataset.status === activeStatus;
                const rowDate = row.dataset.date || "";
                const matchDate = !dateVal || rowDate === dateVal;
                const show = matchStatus && matchDate;
                row.style.display = show ? "" : "none";
                const next = row.nextElementSibling;
                if (next && next.classList.contains("packing-slip-row") && !show) {
                    next.classList.remove("open");
                }
            });
        }
        document.getElementById("supply-date-filter")?.addEventListener("change", applySupplyOrderFilters);

        function applyCustomerOrderFilters() {
            const custSection = document.getElementById("tab-customer-orders");
            if (!custSection) return;
            const activeFulfill = custSection.querySelector(".status-tab[data-fulfillment].active")?.dataset.fulfillment || "all";
            const statusFilter = document.getElementById("customer-status-filter")?.value || "all";
            const dateVal = document.getElementById("customer-date-filter")?.value || "";

            custSection.querySelectorAll("tbody tr").forEach((row) => {
                const fulfillmentText = (row.cells[3]?.textContent || "").trim().toLowerCase();
                const rowStatus = row.querySelector("select")?.value || "pending";
                const rowDate = row.dataset.date || "";
                const matchFulfill = activeFulfill === "all" || fulfillmentText === activeFulfill;
                const matchStatus = statusFilter === "all" || rowStatus === statusFilter;
                const matchDate = !dateVal || rowDate === dateVal;
                row.style.display = matchFulfill && matchStatus && matchDate ? "" : "none";
            });
        }
        document.getElementById("customer-status-filter")?.addEventListener("change", applyCustomerOrderFilters);
        document.getElementById("customer-date-filter")?.addEventListener("change", applyCustomerOrderFilters);

        // 10f. Shared Supply Orders Store (Connects Franchisee & Admin Portals)
        const SUPPLY_ORDERS_KEY = "fattys_supply_orders";
        const getSupplyOrders = () => {
            try { return JSON.parse(localStorage.getItem(SUPPLY_ORDERS_KEY) || "[]"); }
            catch { return []; }
        };
        const saveSupplyOrders = (orders) => {
            localStorage.setItem(SUPPLY_ORDERS_KEY, JSON.stringify(orders));
        };
        const formatStatusLabel = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Pending");

        const renderStoredOrdersForFranchisee = () => {
            const historyBody = document.querySelector("#tab-order-history tbody");
            const recentBody = document.querySelector("#tab-dashboard .recent-orders-panel tbody");
            if (!historyBody && !recentBody) return;

            const orders = getSupplyOrders();
            if (orders.length === 0) return;

            if (historyBody) {
                historyBody.querySelectorAll(".dynamic-supply-row").forEach((el) => el.remove());
                const rowsHtml = orders.map((o) => `
                    <tr class="order-row dynamic-supply-row" data-status="${o.status}">
                        <td>${o.id}</td>
                        <td>${o.orderDate}</td>
                        <td>${o.deliveryDate}</td>
                        <td>${o.totalText}</td>
                        <td><span class="status-badge ${o.status}">${formatStatusLabel(o.status)}</span></td>
                        <td>
                            <button type="button" class="btn-expand-receipt" aria-expanded="false" aria-label="Toggle itemized receipt for ${o.id}">
                                <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                            </button>
                        </td>
                    </tr>
                    <tr class="receipt-detail-row dynamic-supply-row">
                        <td colspan="6">
                            <div class="receipt-box">
                                <h4>Itemized Receipt — ${o.id}</h4>
                                <ul>
                                    ${(o.items || []).map((it) => `<li>${it.name} × ${it.qty} — ${formatPeso(it.lineTotal)}</li>`).join("")}
                                </ul>
                                ${o.notes ? `<p class="packing-slip-notes"><strong>Note:</strong> ${o.notes}</p>` : ""}
                            </div>
                        </td>
                    </tr>
                `).join("");
                historyBody.insertAdjacentHTML("afterbegin", rowsHtml);
            }

            if (recentBody) {
                recentBody.querySelectorAll(".dynamic-supply-row").forEach((el) => el.remove());
                const recentHtml = orders.slice(0, 5).map((o) => {
                    const itemCount = (o.items || []).reduce((sum, it) => sum + (Number(it.qty) || 1), 0) || (o.items || []).length;
                    return `
                    <tr class="dynamic-supply-row">
                        <td>${o.id}</td>
                        <td>${o.orderDate || o.deliveryDate}</td>
                        <td>${itemCount} items</td>
                        <td>${o.totalText || "₱ 0.00"}</td>
                        <td><span class="status-badge ${o.status}">${formatStatusLabel(o.status)}</span></td>
                    </tr>`;
                }).join("");
                recentBody.insertAdjacentHTML("afterbegin", recentHtml);
            }
        };

        const renderStoredOrdersForAdmin = () => {
            const supplyBody = document.querySelector("#tab-supply-orders tbody");
            const queueBody = document.querySelector("#tab-admin-dashboard .incoming-queue-panel tbody");
            if (!supplyBody && !queueBody) return;

            const orders = getSupplyOrders();
            if (orders.length === 0) return;

            if (supplyBody) {
                supplyBody.querySelectorAll(".dynamic-supply-row").forEach((el) => el.remove());
                const rowsHtml = orders.map((o) => `
                    <tr class="order-row dynamic-supply-row" data-status="${o.status}" data-order-id="${o.id}" data-date="${o.deliveryDate || ""}">
                        <td>${o.id}</td>
                        <td>${o.branch}</td>
                        <td>${o.deliveryDate}</td>
                        <td>${o.totalText}</td>
                        <td>
                            <select aria-label="Update status for ${o.id}">
                                <option value="pending"${o.status === "pending" ? " selected" : ""}>Pending</option>
                                <option value="approved"${o.status === "approved" ? " selected" : ""}>Approved</option>
                                <option value="dispatched"${o.status === "dispatched" ? " selected" : ""}>Dispatched</option>
                                <option value="delivered"${o.status === "delivered" ? " selected" : ""}>Delivered</option>
                            </select>
                        </td>
                        <td>
                            <button type="button" class="btn-expand-packing-slip" aria-expanded="false" aria-label="Toggle packing slip for ${o.id}">
                                <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                            </button>
                        </td>
                    </tr>
                    <tr class="packing-slip-row dynamic-supply-row">
                        <td colspan="6">
                            <div class="packing-slip-box">
                                <h4>Itemized Packing Slip — ${o.id} (${o.branch})</h4>
                                <ul>
                                    ${(o.items || []).map((it) => `<li>${it.name} × ${it.qty}</li>`).join("")}
                                </ul>
                                ${o.notes ? `<p class="packing-slip-notes"><strong>Franchisee Note:</strong> ${o.notes}</p>` : ""}
                            </div>
                        </td>
                    </tr>
                `).join("");
                supplyBody.insertAdjacentHTML("afterbegin", rowsHtml);
            }

            if (queueBody) {
                queueBody.querySelectorAll(".dynamic-supply-row").forEach((el) => el.remove());
                const queueHtml = orders.slice(0, 5).map((o) => `
                    <tr class="dynamic-supply-row" data-order-id="${o.id}">
                        <td>${o.id}</td>
                        <td>${o.branch}</td>
                        <td>${o.deliveryDate}</td>
                        <td>${o.totalText}</td>
                        <td><span class="status-badge ${o.status}">${formatStatusLabel(o.status)}</span></td>
                    </tr>
                `).join("");
                queueBody.insertAdjacentHTML("afterbegin", queueHtml);
            }
        };

        const renderStoredCustomerOrdersForAdmin = () => {
            const custBody = document.querySelector("#tab-customer-orders tbody");
            if (!custBody) return;
            let custOrders = [];
            try { custOrders = JSON.parse(localStorage.getItem("fattys_customer_orders") || "[]"); }
            catch { custOrders = []; }
            if (custOrders.length === 0) return;

            custBody.querySelectorAll(".dynamic-cust-row").forEach((el) => el.remove());
            const rowsHtml = custOrders.map((co) => `
                <tr class="dynamic-cust-row" data-cust-order-id="${co.id}" data-date="${co.dateISO || ""}">
                    <td>${co.id}</td>
                    <td>${co.customer}</td>
                    <td>${co.branch}</td>
                    <td>${co.fulfillment || "Pickup"}</td>
                    <td>${co.payment}</td>
                    <td>${co.proofSummary ? `<a href="#" class="proof-link" data-proof-order="${co.id}">${co.proofImg ? "View Proof" : co.proofSummary}</a>` : "—"}</td>
                    <td>${co.total}</td>
                    <td>
                        <select aria-label="Update status for ${co.id}">
                            <option value="pending"${co.status === "pending" ? " selected" : ""}>Pending</option>
                            <option value="preparing"${co.status === "preparing" ? " selected" : ""}>Preparing</option>
                            <option value="ready"${co.status === "ready" ? " selected" : ""}>Ready for Pickup</option>
                            <option value="completed"${co.status === "completed" ? " selected" : ""}>Completed</option>
                        </select>
                    </td>
                </tr>
            `).join("");
            custBody.insertAdjacentHTML("afterbegin", rowsHtml);
        };

        const syncPortalKPIs = () => {
            const pendingSupplyCount = document.querySelectorAll('#tab-supply-orders tbody tr.order-row[data-status="pending"]').length;
            const adminPendingKpi = document.querySelector("#tab-admin-dashboard .kpi-card:first-child .kpi-value");
            if (adminPendingKpi) {
                adminPendingKpi.textContent = String(pendingSupplyCount);
            }

            const pendingCustCount = Array.from(document.querySelectorAll("#tab-customer-orders tbody tr select"))
                .filter((sel) => sel.value === "pending").length;
            const adminPendingCustKpi = document.querySelector("#tab-admin-dashboard .kpi-card:nth-child(3) .kpi-value");
            if (adminPendingCustKpi) {
                adminPendingCustKpi.textContent = String(pendingCustCount);
            }

            // New Inquiries KPI + Red Pill Badges
            let custInquiries = [];
            try { custInquiries = JSON.parse(localStorage.getItem("fattys_customer_inquiries") || "[]"); }
            catch { custInquiries = []; }
            const newCustInqCount = custInquiries.filter((i) => i.status === "new").length;
            const newFranchiseInqCount = Array.from(document.querySelectorAll("#subtab-franchise-inquiries tbody tr select"))
                .filter((sel) => sel.value === "new").length;
            const totalNewInquiries = newCustInqCount + newFranchiseInqCount;

            const adminNewInqKpi = document.querySelector("#tab-admin-dashboard .kpi-card:nth-child(4) .kpi-value");
            if (adminNewInqKpi) {
                adminNewInqKpi.textContent = String(totalNewInquiries);
            }

            const navInqBadge = document.getElementById("nav-inquiries-badge");
            if (navInqBadge) {
                navInqBadge.textContent = String(totalNewInquiries);
                navInqBadge.hidden = totalNewInquiries === 0;
            }
            const subtabInqBadge = document.getElementById("subtab-inquiries-badge");
            if (subtabInqBadge) {
                subtabInqBadge.textContent = String(newCustInqCount);
                subtabInqBadge.hidden = newCustInqCount === 0;
            }
            const subtabFranchiseBadge = document.getElementById("subtab-franchise-inquiries-badge");
            if (subtabFranchiseBadge) {
                subtabFranchiseBadge.textContent = String(newFranchiseInqCount);
                subtabFranchiseBadge.hidden = newFranchiseInqCount === 0;
            }

            // Franchisee Portal KPIs: Active Orders, Next Delivery Date & Monthly Spend
            const franchiseActiveCount = document.querySelectorAll('#tab-order-history tbody tr.order-row:not([data-status="delivered"])').length;
            const franchiseActiveKpi = document.querySelector("#tab-dashboard .kpi-card:first-child .kpi-value");
            if (franchiseActiveKpi) {
                franchiseActiveKpi.textContent = String(franchiseActiveCount);
            }

            const orders = getSupplyOrders();
            const nextDeliveryKpi = document.querySelector("#tab-dashboard .kpi-card:nth-child(2) .kpi-value");
            if (nextDeliveryKpi) {
                const upcoming = orders
                    .filter((o) => o.status !== "delivered" && o.deliveryDate && o.deliveryDate !== "TBD")
                    .map((o) => o.deliveryDate)
                    .sort();
                nextDeliveryKpi.textContent = upcoming.length > 0 ? upcoming[0] : "No upcoming";
            }

            const monthlySpendKpi = document.querySelector("#tab-dashboard .kpi-card:nth-child(3) .kpi-value");
            if (monthlySpendKpi) {
                const spendTotal = orders.reduce((sum, o) => sum + parsePrice(o.totalText || "0"), 0);
                monthlySpendKpi.textContent = formatPeso(spendTotal);
            }
        };

        const renderCustomAdminRows = () => {
            try {
                const supplyBody = document.querySelector("#subtab-commissary-catalog tbody");
                const customSupplies = JSON.parse(localStorage.getItem("fattys_custom_supplies") || "[]");
                if (supplyBody && customSupplies.length > 0) {
                    supplyBody.querySelectorAll("tr.dynamic-supply-row").forEach((el) => el.remove());
                    customSupplies.forEach((item) => {
                        supplyBody.insertAdjacentHTML("beforeend", `
                            <tr class="dynamic-supply-row" data-supply-name="${item.name}">
                                <td>${item.name}</td>
                                <td>${item.category}</td>
                                <td>${item.unit}</td>
                                <td><input type="number" value="${item.price}" min="0" aria-label="Unit price for ${item.name}"></td>
                                <td><button type="button" class="btn-save-row">Save</button></td>
                            </tr>
                        `);
                    });
                }

                const menuBody = document.querySelector("#subtab-public-menu tbody");
                const customDishes = JSON.parse(localStorage.getItem("fattys_custom_menu_dishes") || "[]");
                if (menuBody && customDishes.length > 0) {
                    menuBody.querySelectorAll("tr.dynamic-dish-row").forEach((el) => el.remove());
                    customDishes.forEach((dish) => {
                        menuBody.insertAdjacentHTML("beforeend", `
                            <tr class="dynamic-dish-row" data-dish-name="${dish.name}">
                                <td>${dish.name}</td>
                                <td>${dish.category}</td>
                                <td><input type="number" value="${dish.price}" min="0" aria-label="Price for ${dish.name}"></td>
                                <td><input type="checkbox"${dish.available !== false ? " checked" : ""} aria-label="Availability for ${dish.name}"></td>
                                <td><button type="button" class="btn-save-row">Save</button></td>
                            </tr>
                        `);
                    });
                }

                const franchiseeBody = document.querySelector("#subtab-active-franchisees tbody");
                const customFranchisees = JSON.parse(localStorage.getItem("fattys_franchisee_accounts") || "[]");
                if (franchiseeBody && customFranchisees.length > 0) {
                    franchiseeBody.querySelectorAll("tr.dynamic-franchisee-row").forEach((el) => el.remove());
                    customFranchisees.forEach((acc) => {
                        const cls = (acc.status || "Active").toLowerCase();
                        franchiseeBody.insertAdjacentHTML("beforeend", `
                            <tr class="dynamic-franchisee-row">
                                <td>${acc.branch}</td>
                                <td>${acc.name}</td>
                                <td>${acc.email}</td>
                                <td><span class="status-badge ${cls}">${acc.status || "Active"}</span></td>
                                <td><button type="button" class="btn-manage-account">Manage</button></td>
                            </tr>
                        `);
                    });
                }
            } catch {
            }
        };

        const syncAdminCatalogInputsFromStorage = () => {
            renderCustomAdminRows();
            try {
                const supplyOv = JSON.parse(localStorage.getItem("fattys_commissary_overrides") || "{}");
                document.querySelectorAll("#subtab-commissary-catalog tbody tr[data-supply-name]").forEach((row) => {
                    const ov = supplyOv[row.dataset.supplyName];
                    if (!ov) return;
                    const priceInput = row.querySelector("input[type='number']");
                    if (priceInput && typeof ov.price === "number") priceInput.value = String(ov.price);
                });

                const menuOv = JSON.parse(localStorage.getItem("fattys_public_menu_overrides") || "{}");
                document.querySelectorAll("#subtab-public-menu tbody tr[data-dish-name]").forEach((row) => {
                    const ov = menuOv[row.dataset.dishName];
                    if (!ov) return;
                    const priceInput = row.querySelector("input[type='number']");
                    const availCheck = row.querySelector("input[type='checkbox']");
                    if (priceInput && typeof ov.price === "number") priceInput.value = String(ov.price);
                    if (availCheck && typeof ov.available === "boolean") availCheck.checked = ov.available;
                });

                const frInqStatus = JSON.parse(localStorage.getItem("fattys_franchise_inquiries_status") || "{}");
                document.querySelectorAll("#subtab-franchise-inquiries tbody tr").forEach((row) => {
                    const id = row.cells[0]?.textContent.trim();
                    const sel = row.querySelector("select");
                    if (id && sel && frInqStatus[id]) {
                        sel.value = frInqStatus[id];
                    }
                    if (sel) row.dataset.inqStatus = sel.value;
                });
            } catch {
            }
        };

        renderStoredOrdersForFranchisee();
        renderStoredOrdersForAdmin();
        renderStoredCustomerOrdersForAdmin();
        syncAdminCatalogInputsFromStorage();
        syncPortalKPIs();

        // 10g. Franchisee Portal: Supply Steppers, Summary, Reorder, Submit & Catalog Filter
        const catalogGrid = document.getElementById("commissary-catalog");
        const summaryItemsEl = document.getElementById("supply-summary-items");
        const summaryTotalEl = document.getElementById("supply-order-total");
        const supplyOrderForm = document.getElementById("supply-order-form");

        const collectSelectedSupplies = () => {
            if (!catalogGrid) return { selected: [], total: 0 };
            const selected = [];
            let total = 0;

            catalogGrid.querySelectorAll(".supply-item-card").forEach((card) => {
                const input = card.querySelector("input[type='number']");
                const qty = parseInt(input?.value || "0", 10) || 0;
                if (qty > 0) {
                    const name = card.querySelector(".supply-item-name")?.textContent.trim() || "Supply Item";
                    const rawPrice = parsePrice(card.querySelector(".supply-item-price")?.textContent || "0");
                    const unitPrice = rawPrice > 0 ? rawPrice : 350;
                    const lineTotal = unitPrice * qty;
                    total += lineTotal;
                    selected.push({ name, qty, lineTotal });
                }
            });
            return { selected, total };
        };

        const syncSupplySummary = () => {
            if (!catalogGrid || !summaryItemsEl || !summaryTotalEl) return;
            const { selected, total } = collectSelectedSupplies();

            if (selected.length === 0) {
                summaryItemsEl.innerHTML = `<p class="empty-summary-msg">No supplies selected yet.</p>`;
            } else {
                summaryItemsEl.innerHTML = selected.map((item) =>
                    `<div class="total-row" style="margin-bottom:8px;"><span>${item.name} × ${item.qty}</span><span>${formatPeso(item.lineTotal)}</span></div>`
                ).join("");
            }
            summaryTotalEl.textContent = formatPeso(total);
        };

        if (catalogGrid) {
            // Render Admin-added custom supply items & apply price overrides to Franchisee Order Supplies
            try {
                const customSupplies = JSON.parse(localStorage.getItem("fattys_custom_supplies") || "[]");
                const mapSupplyCategory = (cat = "") => {
                    const c = cat.toLowerCase();
                    if (c.includes("meat")) return "meats";
                    if (c.includes("bun") || c.includes("bread")) return "buns";
                    if (c.includes("dairy") || c.includes("cheese")) return "dairy";
                    if (c.includes("sauce")) return "sauces";
                    if (c.includes("side") || c.includes("snack")) return "sides";
                    if (c.includes("pack")) return "packaging";
                    return "all";
                };
                customSupplies.forEach((item) => {
                    const catSlug = mapSupplyCategory(item.category);
                    catalogGrid.insertAdjacentHTML("beforeend", `
                        <article class="supply-item-card" data-category="${catSlug}">
                            <div class="supply-item-info">
                                <h3 class="supply-item-name">${item.name}</h3>
                                <span class="supply-item-unit">${item.unit}</span>
                                <span class="supply-item-price">${formatPeso(Number(item.price) || 0)}</span>
                            </div>
                            <div class="qty-stepper">
                                <button type="button" class="qty-minus" aria-label="Decrease ${item.name}">-</button>
                                <input type="number" value="0" min="0" aria-label="Quantity for ${item.name}">
                                <button type="button" class="qty-plus" aria-label="Increase ${item.name}">+</button>
                            </div>
                        </article>
                    `);
                });

                const supplyOv = JSON.parse(localStorage.getItem("fattys_commissary_overrides") || "{}");
                catalogGrid.querySelectorAll(".supply-item-card").forEach((card) => {
                    const itemName = card.querySelector(".supply-item-name")?.textContent.trim() || "";
                    const ov = supplyOv[itemName];
                    if (!ov) return;
                    const priceEl = card.querySelector(".supply-item-price");
                    if (priceEl && typeof ov.price === "number" && ov.price > 0) {
                        priceEl.textContent = formatPeso(ov.price);
                    }
                });
            } catch {
            }

            catalogGrid.addEventListener("click", (e) => {
                const minusBtn = e.target.closest(".qty-minus");
                const plusBtn = e.target.closest(".qty-plus");
                if (!minusBtn && !plusBtn) return;

                const stepper = (minusBtn || plusBtn).closest(".qty-stepper");
                const input = stepper?.querySelector("input[type='number']");
                if (!input) return;
                let val = parseInt(input.value || "0", 10) || 0;
                if (minusBtn && val > 0) val -= 1;
                if (plusBtn) val += 1;
                input.value = String(val);
                syncSupplySummary();
            });

            catalogGrid.addEventListener("input", (e) => {
                if (e.target.matches("input[type='number']")) {
                    if (parseInt(e.target.value || "0", 10) < 0) e.target.value = "0";
                    syncSupplySummary();
                }
            });

            const supplySearch = document.getElementById("supply-search");
            const supplyCatFilter = document.getElementById("supply-category-filter");
            const filterCatalog = () => {
                const q = (supplySearch?.value || "").trim().toLowerCase();
                const cat = supplyCatFilter?.value || "all";
                catalogGrid.querySelectorAll(".supply-item-card").forEach((card) => {
                    const name = card.querySelector(".supply-item-name")?.textContent.toLowerCase() || "";
                    const matchText = !q || name.includes(q);
                    const matchCat = cat === "all" || card.dataset.category === cat;
                    card.style.display = matchText && matchCat ? "" : "none";
                });
            };
            supplySearch?.addEventListener("input", filterCatalog);
            supplyCatFilter?.addEventListener("change", filterCatalog);

            // Quick Reorder Staples
            portalLayout.querySelectorAll(".btn-quick-reorder").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const stapleName = btn.closest(".staple-item")?.querySelector(".staple-name")?.textContent.trim().toLowerCase() || "";
                    const matchCard = Array.from(catalogGrid.querySelectorAll(".supply-item-card")).find((c) =>
                        (c.querySelector(".supply-item-name")?.textContent.toLowerCase() || "").includes(stapleName.split(" ")[0])
                    ) || catalogGrid.querySelector(".supply-item-card");

                    const input = matchCard?.querySelector("input[type='number']");
                    if (input) {
                        input.value = String((parseInt(input.value || "0", 10) || 0) + 1);
                        syncSupplySummary();
                    }
                    activateTab("order-supplies");
                });
            });

            // Submit Supply Order -> confirm first, then save to shared localStorage for Admin Portal
            const confirmSupplyModal = document.getElementById("confirm-supply-modal");
            const cancelSupplyBtn = document.getElementById("cancel-supply-order");
            const confirmSupplyBtn = document.getElementById("confirm-supply-order");

            const finalizeSupplyOrder = () => {
                const { selected, total } = collectSelectedSupplies();
                const totalText = formatPeso(total);
                if (total <= 0 || selected.length === 0) return;

                const deliveryDate = document.getElementById("preferred-delivery-date")?.value || "TBD";
                const notes = document.getElementById("supply-order-notes")?.value.trim() || "";
                const branch = document.getElementById("summary-branch-name")?.textContent.trim() || "Taguig City";
                const orderId = `#SO-${Math.floor(1000 + Math.random() * 9000)}`;
                const today = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

                const orders = getSupplyOrders();
                orders.unshift({
                    id: orderId,
                    branch,
                    orderDate: today,
                    deliveryDate,
                    totalText,
                    status: "pending",
                    notes,
                    items: selected
                });
                saveSupplyOrders(orders);
                fetch("http://localhost:3000/api/franchisee/orders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        branch_name: branch,
                        delivery_date: deliveryDate,
                        notes,
                        items: selected
                    })
                }).catch((err) => console.error("Supply order DB sync error:", err));

                renderStoredOrdersForFranchisee();
                syncPortalKPIs();

                try {
                    const notifs = JSON.parse(localStorage.getItem("fattys_portal_notifications") || "[]");
                    notifs.unshift({ id: `n-${Date.now()}`, text: `<strong>${orderId}</strong> submitted for ${deliveryDate}.` });
                    localStorage.setItem("fattys_portal_notifications", JSON.stringify(notifs));
                } catch {
                }

                catalogGrid.querySelectorAll("input[type='number']").forEach((inp) => { inp.value = "0"; });
                syncSupplySummary();
                supplyOrderForm.reset();
                activateTab("order-history");
            };

            supplyOrderForm?.addEventListener("submit", (e) => {
                e.preventDefault();
                const { selected, total } = collectSelectedSupplies();
                if (total <= 0 || selected.length === 0) {
                    alert("Please select at least 1 supply item before submitting.");
                    return;
                }
                if (confirmSupplyModal) {
                    confirmSupplyModal.hidden = false;
                } else {
                    finalizeSupplyOrder();
                }
            });

            cancelSupplyBtn?.addEventListener("click", () => {
                if (confirmSupplyModal) confirmSupplyModal.hidden = true;
            });

            confirmSupplyModal?.addEventListener("click", (e) => {
                if (e.target === confirmSupplyModal) confirmSupplyModal.hidden = true;
            });

            confirmSupplyBtn?.addEventListener("click", () => {
                if (confirmSupplyModal) confirmSupplyModal.hidden = true;
                finalizeSupplyOrder();
            });
        }

        // 10h. Admin Portal: Order Status Selectors & Row Action Buttons
        portalLayout.addEventListener("change", (e) => {
            if (e.target.matches(".portal-table select")) {
                const row = e.target.closest("tr.order-row");
                if (row) {
                    const newStatus = e.target.value;
                    row.dataset.status = newStatus;
                    const orderId = row.dataset.orderId || row.cells[0]?.textContent.trim();
                    if (orderId) {
                        const orders = getSupplyOrders();
                        const match = orders.find((o) => o.id === orderId);
                        if (match) {
                            match.status = newStatus;
                            saveSupplyOrders(orders);
                        }

                        fetch(`http://localhost:3000/api/admin/supply-orders/${orderId}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: newStatus })
                        }).catch((err) => console.error("Status update DB sync error:", err));
                        
                        const queueBadge = document.querySelector(`#tab-admin-dashboard .incoming-queue-panel tr[data-order-id="${orderId}"] .status-badge`);
                        if (queueBadge) {
                            queueBadge.className = `status-badge ${newStatus}`;
                            queueBadge.textContent = formatStatusLabel(newStatus);
                        }
                        syncPortalKPIs();
                    }
                } else {
                    const custRow = e.target.closest("tr[data-cust-order-id]");
                    if (custRow) {
                        const custId = custRow.dataset.custOrderId;
                        try {
                            const custOrders = JSON.parse(localStorage.getItem("fattys_customer_orders") || "[]");
                            const match = custOrders.find((c) => c.id === custId);
                            if (match) {
                                match.status = e.target.value;
                                localStorage.setItem("fattys_customer_orders", JSON.stringify(custOrders));
                            }
                        } catch {
                        }
                    } else if (e.target.closest("#subtab-franchise-inquiries")) {
                        const tr = e.target.closest("tr");
                        const inqId = tr?.cells[0]?.textContent.trim();
                        if (tr) tr.dataset.inqStatus = e.target.value;
                        if (inqId) {
                            try {
                                const frInqStatus = JSON.parse(localStorage.getItem("fattys_franchise_inquiries_status") || "{}");
                                frInqStatus[inqId] = e.target.value;
                                localStorage.setItem("fattys_franchise_inquiries_status", JSON.stringify(frInqStatus));
                            } catch {
                            }
                        }
                    }
                    syncPortalKPIs();
                }
            }
        });

        portalLayout.addEventListener("click", (e) => {
            const proofLink = e.target.closest(".proof-link[data-proof-order]");
            if (proofLink) {
                e.preventDefault();
                try {
                    const custOrders = JSON.parse(localStorage.getItem("fattys_customer_orders") || "[]");
                    const found = custOrders.find((c) => c.id === proofLink.dataset.proofOrder);
                    if (found?.proofImg) {
                        const win = window.open("", "_blank");
                        if (win) {
                            win.document.write(`<title>Proof — ${found.id}</title><p style="font-family:sans-serif"><strong>${found.id}</strong> (${found.proofSummary || found.payment})</p><img src="${found.proofImg}" style="max-width:100%;border-radius:8px;">`);
                        }
                    } else {
                        alert(`${proofLink.dataset.proofOrder}: ${found?.proofSummary || "No image proof attached."}`);
                    }
                } catch {
                }
                return;
            }
            const saveBtn = e.target.closest(".btn-save-row");
            if (saveBtn) {
                const row = saveBtn.closest("tr");
                if (row?.dataset.supplyName) {
                    try {
                        const supplyOv = JSON.parse(localStorage.getItem("fattys_commissary_overrides") || "{}");
                        supplyOv[row.dataset.supplyName] = {
                            price: parseFloat(row.querySelector("input[type='number']")?.value || "0") || 0,
                            inStock: true
                        };
                        localStorage.setItem("fattys_commissary_overrides", JSON.stringify(supplyOv));
                    } catch {
                    }
                } else if (row?.dataset.dishName) {
                    try {
                        const menuOv = JSON.parse(localStorage.getItem("fattys_public_menu_overrides") || "{}");
                        menuOv[row.dataset.dishName] = {
                            price: parseFloat(row.querySelector("input[type='number']")?.value || "0") || 0,
                            available: Boolean(row.querySelector("input[type='checkbox']")?.checked)
                        };
                        localStorage.setItem("fattys_public_menu_overrides", JSON.stringify(menuOv));
                    } catch {
                    }
                }

                const original = saveBtn.dataset.origLabel || saveBtn.textContent;
                saveBtn.dataset.origLabel = original;
                saveBtn.textContent = "Saved!";
                saveBtn.classList.add("is-saved");
                setTimeout(() => {
                    saveBtn.textContent = original;
                    saveBtn.classList.remove("is-saved");
                }, 1600);
            }
            const viewAllBtn = e.target.closest(".btn-view-all[data-goto-tab]");
            if (viewAllBtn) {
                activateTab(viewAllBtn.dataset.gotoTab);
                return;
            }
            const manageBtn = e.target.closest(".btn-manage-account");
            if (manageBtn) {
                const row = manageBtn.closest("tr");
                const modal = document.getElementById("manage-franchisee-modal");
                if (row && modal) {
                    const cells = row.querySelectorAll("td");
                    const branchInput = document.getElementById("manage-branch-name");
                    const nameInput = document.getElementById("manage-franchisee-name");
                    const emailInput = document.getElementById("manage-login-email");
                    const statusSelect = document.getElementById("manage-access-status");
                    if (branchInput) branchInput.value = cells[0]?.textContent.trim() || "";
                    if (nameInput) nameInput.value = cells[1]?.textContent.trim() || "";
                    if (emailInput) emailInput.value = cells[2]?.textContent.trim() || "";
                    if (statusSelect) statusSelect.value = cells[3]?.textContent.trim() || "Active";
                    modal._activeRow = row;
                    modal.hidden = false;
                }
            }
            const addBtn = e.target.closest(".btn-add-item");
            if (addBtn) {
                const action = addBtn.dataset.addAction;
                const modalMap = {
                    supply: "add-supply-modal",
                    dish: "add-dish-modal",
                    franchisee: "create-franchisee-modal"
                };
                const targetModal = document.getElementById(modalMap[action] || "");
                if (targetModal) {
                    targetModal.hidden = false;
                }
            }
        });

        // Generic close buttons & backdrop clicks for Admin Add/Create modals
        document.querySelectorAll("[data-close-modal]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const modal = document.getElementById(btn.dataset.closeModal);
                if (modal) modal.hidden = true;
            });
        });
        ["add-supply-modal", "add-dish-modal", "create-franchisee-modal"].forEach((id) => {
            const modalEl = document.getElementById(id);
            modalEl?.addEventListener("click", (e) => {
                if (e.target === modalEl) modalEl.hidden = true;
            });
        });

        document.getElementById("add-supply-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("new-supply-name")?.value.trim();
            const category = document.getElementById("new-supply-category")?.value || "Meats & Patties";
            const unit = document.getElementById("new-supply-unit")?.value.trim() || "Per pack";
            const price = parseFloat(document.getElementById("new-supply-price")?.value || "0") || 0;
            if (!name) return;

            try {
                const list = JSON.parse(localStorage.getItem("fattys_custom_supplies") || "[]");
                list.push({ name, category, unit, price });
                localStorage.setItem("fattys_custom_supplies", JSON.stringify(list));
            } catch {
            }
            renderCustomAdminRows();
            e.target.reset();
            const m = document.getElementById("add-supply-modal");
            if (m) m.hidden = true;
        });

        document.getElementById("add-dish-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("new-dish-name")?.value.trim();
            const category = document.getElementById("new-dish-category")?.value || "Burgers";
            const price = parseFloat(document.getElementById("new-dish-price")?.value || "0") || 0;
            const available = Boolean(document.getElementById("new-dish-available")?.checked);
            if (!name) return;

            try {
                const list = JSON.parse(localStorage.getItem("fattys_custom_menu_dishes") || "[]");
                list.push({ name, category, price, available });
                localStorage.setItem("fattys_custom_menu_dishes", JSON.stringify(list));
            } catch {
            }
            renderCustomAdminRows();
            e.target.reset();
            const availEl = document.getElementById("new-dish-available");
            if (availEl) availEl.checked = true;
            const m = document.getElementById("add-dish-modal");
            if (m) m.hidden = true;
        });

        document.getElementById("create-franchisee-form")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const branch = document.getElementById("new-branch-name")?.value.trim();
            const name = document.getElementById("new-franchisee-name")?.value.trim();
            const email = document.getElementById("new-login-email")?.value.trim().toLowerCase();
            const status = document.getElementById("new-access-status")?.value || "Active";
            if (!branch || !name || !email) return;

            try {
                const list = JSON.parse(localStorage.getItem("fattys_franchisee_accounts") || "[]");
                list.push({ branch, name, email, status });
                localStorage.setItem("fattys_franchisee_accounts", JSON.stringify(list));
            } catch {
            }
            renderCustomAdminRows();
            e.target.reset();
            const m = document.getElementById("create-franchisee-modal");
            if (m) m.hidden = true;
        });

        const manageModal = document.getElementById("manage-franchisee-modal");
        const manageForm = document.getElementById("manage-franchisee-form");
        const closeManageModal = () => {
            if (manageModal) manageModal.hidden = true;
        };
        document.getElementById("close-manage-franchisee")?.addEventListener("click", closeManageModal);
        document.getElementById("cancel-manage-franchisee")?.addEventListener("click", closeManageModal);
        manageModal?.addEventListener("click", (e) => {
            if (e.target === manageModal) closeManageModal();
        });
        manageForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const row = manageModal?._activeRow;
            if (row) {
                const cells = row.querySelectorAll("td");
                const newBranch = document.getElementById("manage-branch-name")?.value.trim();
                const newName = document.getElementById("manage-franchisee-name")?.value.trim();
                const newEmail = document.getElementById("manage-login-email")?.value.trim();
                const newStatus = document.getElementById("manage-access-status")?.value || "Active";
                if (cells[0] && newBranch) cells[0].textContent = newBranch;
                if (cells[1] && newName) cells[1].textContent = newName;
                if (cells[2] && newEmail) cells[2].textContent = newEmail;
                if (cells[3]) {
                    const cls = newStatus.toLowerCase();
                    cells[3].innerHTML = `<span class="status-badge ${cls}">${newStatus}</span>`;
                }
            }
            closeManageModal();
        });

        // 10i. Customer Inquiries in Admin Portal (Accordion + Status Sync)
        const INQUIRIES_KEY = "fattys_customer_inquiries";
        const custInqBody = document.querySelector("#customer-inquiries-table tbody");
        if (custInqBody) {
            try {
                const inquiries = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || "[]");
                if (inquiries.length > 0) {
                    custInqBody.innerHTML = inquiries.map((inq) => {
                        const preview = inq.message.length > 36 ? `${inq.message.slice(0, 36)}...` : inq.message;
                        return `
                        <tr data-inquiry-id="${inq.id}" data-inq-status="${inq.status}">
                            <td>${inq.id}</td>
                            <td>${inq.name}</td>
                            <td>${inq.email}</td>
                            <td>${inq.topic}</td>
                            <td class="inquiry-msg-cell">
                                <details class="inquiry-msg-accordion">
                                    <summary>${preview}</summary>
                                    <p>${inq.message}</p>
                                </details>
                            </td>
                            <td>${inq.date}</td>
                            <td>
                                <select aria-label="Update status for ${inq.id}">
                                    <option value="new"${inq.status === "new" ? " selected" : ""}>New</option>
                                    <option value="replied"${inq.status === "replied" ? " selected" : ""}>Replied</option>
                                    <option value="resolved"${inq.status === "resolved" ? " selected" : ""}>Resolved</option>
                                </select>
                            </td>
                        </tr>`;
                    }).join("");
                }

                custInqBody.addEventListener("change", (e) => {
                    if (!e.target.matches("select")) return;
                    const tr = e.target.closest("tr[data-inquiry-id]");
                    if (!tr) return;
                    tr.dataset.inqStatus = e.target.value;
                    try {
                        const list = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || "[]");
                        const match = list.find((item) => item.id === tr.dataset.inquiryId);
                        if (match) {
                            match.status = e.target.value;
                            localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list));
                        }
                    } catch {
                    }
                    syncPortalKPIs();
                });
            } catch {
            }
        }
    }

    /* ======================================================================
       11. PUBLIC CUSTOMER INQUIRY FORM (faqs.html#inquire -> Admin Portal)
       ====================================================================== */
    const inquiryForm = document.getElementById("customer-inquiry-form");
    if (inquiryForm) {
        const successMsg = document.getElementById("inquiry-success-msg");
        inquiryForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("inq-name")?.value.trim() || "";
            const email = document.getElementById("inq-email")?.value.trim() || "";
            const topic = document.getElementById("inq-topic")?.value || "General Question";
            const message = document.getElementById("inq-message")?.value.trim() || "";
            if (!name || !email || !message) return;

            const INQUIRIES_KEY = "fattys_customer_inquiries";
            let list = [];
            try { list = JSON.parse(localStorage.getItem(INQUIRIES_KEY) || "[]"); }
            catch { list = []; }

            const newId = `#CI-${Math.floor(100 + Math.random() * 900)}`;
            list.unshift({
                id: newId,
                name,
                email,
                topic,
                message,
                date: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
                status: "new"
            });
            localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list));

            try {
                const notifs = JSON.parse(localStorage.getItem("fattys_portal_notifications") || "[]");
                notifs.unshift({ id: `n-${Date.now()}`, text: `New <strong>${topic}</strong> inquiry (${newId}) from ${name}.` });
                localStorage.setItem("fattys_portal_notifications", JSON.stringify(notifs));
            } catch {
                // Ignore storage errors
            }

            inquiryForm.reset();
            if (successMsg) successMsg.hidden = false;
        });
    }
});
