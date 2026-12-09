# Fatty's American Diner

Official website and franchise/admin portal for **Fatty's American Diner** — serving crispy-edged smashburgers, hotdogs, loaded sides, and classic American diner comfort food in the Philippines.

---

## Pages & Features

### Public Storefront
- **Home (`index.html`)**: Full-bleed smashburger hero, featured video & dish cards, *Crafted the Fatty's Way* ingredient showcase, *Customer Love* testimonials, and a *Partner With Us* franchising inquiry section.
- **Menu (`menu.html`)**: Promotional hero slider, sticky category filter bar with scroll-spy, live menu search, item badges (`NEW`, `BEST SELLER`), and quick add-to-bag.
- **Product Detail (`product-detail.html`)**: Individual menu item breakdown with description, pricing, and add-to-bag controls.
- **About Us (`about.html`)**: Brand story, *Our Journey* 2026 branch timeline, and *Our Mission & Vision*.
- **Order Now (`ordernow.html`)**: Interactive **Leaflet + OpenStreetMap** branch locator with pick-up branch selection and cart integration.
- **Checkout (`checkout.html`)**: Global cart drawer integration and pickup order checkout.
- **Information Pages**:
  - `faqs.html` — Frequently Asked Questions
  - `locations.html` — Branch locations & operating hours
  - `terms.html` — Terms & Conditions
  - `privacy.html` — Privacy Policy

### Franchisee & Admin Portals
- **Portal Login (`portal-login.html`)**: Email validation with Quick Demo Sign-In buttons for testing:
  - **Admin Demo**: `admin@fattysdiner.ph`
  - **Franchisee Demo**: `franchisee@fattysdiner.ph`
- **Franchisee Portal (`franchisee-portal.html`)**: Dashboard overview, supply ordering catalog, quick reorder staples, and supply order history.
- **Admin Portal (`admin-portal.html`)**: Branch supply order management, customer pickup orders, commissary prep summary, and franchisee/inquiry management.

---

## Locations
- **General Trias, Cavite** — Maple Grove, General Trias, Cavite *(Food Truck · Est. May 2026)*
- **Ayala Malls Arca South, Taguig** — Ayala Malls Arca South, Taguig City *(Food Truck · Est. June 2026)*

---

## Tech Stack
- **Markup & Styling**: Semantic HTML5, CSS3 (`style.css` / `style.min.css`, plus page-specific `about.min.css` and `ordernow.min.css`)
- **Interactivity**: Vanilla JavaScript (`index.js` / `index.min.js`)
- **Maps**: [Leaflet 1.9.4](https://leafletjs.com/) with OpenStreetMap tiles
- **Typography & Icons**: Google Fonts (`Anton`, `Alumni Sans`, `Anybody`) and Font Awesome `6.5.1`
- **Assets**: Optimized WebP & SVG graphics with responsive mobile `<picture>` / `srcset` variants

---

## Project Structure

```text
Fattys-American-Diner/
├── index.html
├── menu.html
├── product-detail.html
├── about.html
├── ordernow.html
├── checkout.html
├── locations.html
├── faqs.html
├── terms.html
├── privacy.html
├── portal-login.html
├── franchisee-portal.html
├── admin-portal.html
├── style.css / style.min.css
├── about.min.css
├── ordernow.min.css
├── index.js / index.min.js
└── assets/
    ├── brand-images/
    ├── elements/
    ├── logos/
    └── menu-items/
```

---

## Running Locally

Because this is a static site, no build step is required:

1. Clone the repository.
2. Open `index.html` in a browser, or serve the root directory with a local static server:
   ```bash
   npx serve .
   ```
   (or use the **Live Server** extension in VS Code).
