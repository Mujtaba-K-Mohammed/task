# ProductHub — DummyJSON Explorer

A small, single-file web app that browses the [DummyJSON](https://dummyjson.com) **Products** API. No build tools, no dependencies — just open `index.html` in a browser.

## Features

- **API integration**: fetches from `/products`, `/products/search`, `/products/category/:slug`, `/products/categories`, and `/products/:id`
- **Search**: debounced live search across all products
- **Filtering**: filter by category (dropdown populated from the API)
- **Sorting**: sort by title, price, or rating (asc/desc)
- **Pagination**: "Load More" button that fetches the next page (`limit`/`skip`) and appends results
- **Details view**: click any card to open a modal with full description, image gallery, price/discount, stock, SKU, warranty/shipping/return info, tags, and customer reviews
- **Loading state**: skeleton cards on initial load, disabled/labelled button while loading more
- **Error handling**: try/catch around every fetch, with a friendly error message and a "Try Again" retry button (also handles product-detail fetch failures inside the modal)
- **Empty state**: dedicated message when a search/filter returns no results
- **Responsive design**: fluid card grid, stacked modal layout, and reflowed header controls on mobile (tested down to ~360px width)

## Tech stack

Vanilla HTML, CSS, and JavaScript (ES6+, `fetch`, no frameworks). Chosen deliberately to keep the project dependency-free and trivial to run or deploy anywhere static files are served.

## Project structure

```
dummyjson-app/
├── index.html      # markup only
├── style.css       # all styles
├── script.js       # all app logic (fetching, rendering, events)
└── README.md
```

## Running locally

No build step is required.

1. Clone the repo:
   ```bash
   git clone <your-repo-url>
   cd dummyjson-app
   ```
2. Open `index.html` directly in a browser, **or** serve it locally (recommended, avoids any local `fetch`/CORS quirks in some browsers):
   ```bash
   npx serve .
   # or
   python3 -m http.server 8080
   ```
3. Visit `http://localhost:8080` (or whichever port your server prints).

## Deploying

Since it's a static file, you can deploy it anywhere:

- **GitHub Pages**: push to a repo, enable Pages on the `main` branch (root), done.
- **Netlify / Vercel**: drag-and-drop the folder or connect the repo; no build command needed (or use `index.html` as the output directly).

## Notes on API behavior

- DummyJSON's search and category endpoints are separate from the main `/products` listing, so selecting a category clears any active search term (and vice versa) to keep the query state unambiguous.
- Sorting is applied client-side to the currently loaded page(s) of results so it stays instant and doesn't require extra API round-trips.
- Category dropdown options come from `/products/categories`, which returns `{ slug, name, url }` objects.

## Possible next steps

- Server-side sort via the API's `sortBy`/`order` params combined with pagination
- URL query-param syncing (so filters/search are shareable/bookmarkable)
- A dedicated product detail *page* (route) in addition to the modal, if converted to a router-based framework
