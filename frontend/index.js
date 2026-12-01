document.addEventListener("DOMContentLoaded", () => {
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
});
