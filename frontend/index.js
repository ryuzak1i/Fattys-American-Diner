document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector("header");
    if (!header) return;

    const updateHeaderState = () => {
        header.classList.toggle("scrolled", window.scrollY > 20);
    };

    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
});
