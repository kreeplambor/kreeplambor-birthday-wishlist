```text
    __                             __                   __
   / /__ _____ ___   ___   ____   / /____ _ ____ ___   / /_   ____   _____
  / //_// ___// _ \ / _ \ / __ \ / // __ `// __ `__ \ / __ \ / __ \ / ___/
 / ,<  / /   /  __//  __// /_/ // // /_/ // / / / / // /_/ // /_/ // /
/_/|_|/_/    \___/ \___// .___//_/ \__,_//_/ /_/ /_//_.___/ \____//_/
                       /_/
```

# Wishlist

Static website for a list of gifts and a local editor written in HTML, CSS, and JavaScript. No builds, databases, or external services.

> [RU | EN](README.md)

Public page: https://kreeplambor.github.io/kreeplambor-birthday-wishlist/

## License

This project is released under the [MIT License](LICENSE). The humorous “No rights reserved” line in the footer does not change the license terms.

## Structure

```
index.html          public page
editor.html         local editor, noindex
css/styles.css      common styles, both themes, accordion, card
css/editor.css      editor styles
js/data.js          content: updatedAt and items
js/core.js          validation, formatting, card assembly
js/theme.js         theme before first render and toggle
js/app.js           list and accordion for the public page
js/snow.js          decorative snow on canvas and its config
js/editor.js        editor state, forms, preview, export
images/             product images and placeholder.svg
logo.png            logo in the header
logo.txt            ASCII logo source for the README
favicon.svg         icon
robots.txt          noindex
.nojekyll           disable Jekyll on GitHub Pages
```

## Local viewing

Open `index.html` or `editor.html` by double-clicking. All paths are relative, so no local server is required. The page also works offline except for links to stores and GitHub.

If your browser restricts local files, run a simple static server from the project folder and open the page at `http://localhost`.

## Content

All products are stored in `js/data.js`:

```js
window.WISHLIST_DATA = {
  updatedAt: "2026-12-07",
  items: [
    {
      id: "e-reader",
      title: "e-Reader",
      image: "images/e-reader.webp",
      imageAlt: "An e-reader on a light background",
      description: "First paragraph.\n\nSecond paragraph.",
      links: [
        { store: "Ozon", url: "https://www.ozon.ru/", price: 15990, currency: "RUB" }
      ]
    }
  ]
};
```

Rules:

- `id` — unique, only lowercase Latin, digits, and hyphens;
- `title`, `description`, `image`, `imageAlt` — non-empty strings;
- an empty line separates paragraphs in the description;
- `links` — at least one link; `url` must be `http:` or `https:`;
- `price` — any non‑negative number or `null` (shows “Check the site” when `null`);
- `currency` — three Latin letters, defaults to `RUB`;
- `updatedAt` — date in `YYYY-MM-DD` format.

Product photos live in `images/` (JPEG, PNG, and WebP), with filenames in Latin letters, digits, and hyphens. Alt text matches the item title. The README does not state a specific number of items: the current list is always in `js/data.js`.

### Images

For real products use WebP (JPEG and PNG are also acceptable):

- 4:3 aspect ratio is recommended for consistency; any proportions are shown in full without cropping;
- 800–1200 px on the long side is preferred — file size, not CSS; smaller photos are also acceptable;
- under 200 KB per image;
- filenames in Latin, digits and hyphens;
- files must be placed in `images/` beforehand; the editor cannot upload images;
- every image needs a non-empty `imageAlt` in `data.js`; the editor fills it with the item title.

If a file is not found, the card shows `images/placeholder.svg` while keeping its `alt` text.

The current `images/` folder contains photos of different proportions — mostly 1:1 and 3:4, plus one panoramic image around 2.3:1. So expanded cards have different heights. This is acceptable. If you want uniform height, prepare 4:3 files.

## Editor

1. Open `editor.html`.
2. Click “Add item” or select an existing one.
3. Fill in the name, image path, and description. Alt text is not entered separately: on export it is taken from the name.
4. Add stores, URLs, and prices. Price and currency are optional.
5. Check the preview and errors. Export is blocked while errors exist.
6. Click “Download data.js” and replace the file `js/data.js`.
7. If needed, copy new images into `images/`.
8. Verify the changes with `git diff` and publish.

### Update a price or description

1. Open `editor.html` and select a product.
2. Change the price, description or link.
3. Check the preview and download `data.js`.
4. Replace `js/data.js`, make a commit and push.
5. Open the published page and confirm the update.

The export file sets `updatedAt` automatically; if you edit `js/data.js` manually, update the date yourself. The public page does not display the date: it stays in the data and is validated on load.

## Dark mode

- Defaults to the system theme.
- A button in the header toggles between Light and Dark themes; selection is saved in `localStorage` under `wishlist-theme`.
- `js/theme.js` is attached in `<head>` without `defer`, so the theme is applied before the first render with no flash.
- In a private window or when storage is unavailable, the theme works during the current session.
- Reset the selection by deleting `wishlist-theme` in DevTools.

## Snow

- The public page has decorative snow made of `*` symbols: the canvas layer is fixed to the viewport, so scrolling does not move it.
- The layer does not capture clicks, is hidden from screen readers, and does not affect layout. With `prefers-reduced-motion: reduce` the snowflakes are static.
- Enablement, count and sizes (in `em`) are set in `CONFIG` in `js/snow.js`: the snow runs only with `animation: "snow"`; `"none"` and any other value disable it.

## CSS and scaling

The base font size is not fixed: `html { font-size: 100% }`, `body { font-size: 1rem }`. All sizes — margins, borders, radii, shadows, container, focus, and interactive targets — are set in `rem`/`em`. Flexible sections use `%` and `fr`. CSS contains no `px` values; breakpoints are defined in `em`. Therefore, when you increase the browser's base font size, the interface scales as a whole.

## Privacy and limitations

- `localStorage` is used only for the theme. No analytics, cookies, or external trackers.
- The site is blocked from indexing via `noindex, nofollow` and `robots.txt`. This is not a security measure—anyone who knows the URL can open the page.
- Reservation of gifts is not supported. GitHub Pages does not provide shared storage, and simulating booking via `localStorage` would be misleading: other visitors won't see it. Real reservation would require an external service and a separate data layer.
- The editor is not an admin panel and does not give access to the repository.

## Publishing

Repository: https://github.com/kreeplambor/kreeplambor-birthday-wishlist

1. Push changes to the `main` branch.
2. In GitHub, open **Settings → Pages**.
3. Choose **Deploy from a branch** with branch `main` and folder `/ (root)`.
4. Wait for deployment and open https://kreeplambor.github.io/kreeplambor-birthday-wishlist/
5. Verify that styles, scripts, and all images load without 404.

Publishing commands:

For the first release, add all site files: `index.html`, `editor.html`, `css/`, `js/`, `images/`, `logo.png`, `logo.txt`, `favicon.svg`, `robots.txt`, `.nojekyll`, `LICENSE`, `README.md`, `README-EN.md`. The local `_viewport-test.html` stand is not part of the site.

```text
git add index.html editor.html css js images logo.png logo.txt favicon.svg robots.txt .nojekyll LICENSE README.md README-EN.md
git commit -m "Publish wishlist"
git push
```

For later updates, this is enough:

```text
git add js/data.js images/
git commit -m "Update wishlist"
git push
```

Updating GitHub Pages may take a few minutes because of caching. If needed, perform a hard refresh. If the editor should not be accessible publicly, do not commit `editor.html`; the public page does not depend on it.

## Pre‑publish checklist

- both pages open without console errors or 404;
- accordion opens one item and clicking it again closes it;
- store links open in a new tab;
- widths 320 and mobile portrait 360×720, 400×800 show no horizontal scrolling;
- keyboard navigation: `Tab`, `Enter`, `Space`, visible focus, closed panels are inaccessible;
- Light and Dark themes, theme selection persists, no flash;
- `prefers-reduced-motion` turns off animations;
- snow does not capture clicks, does not move on scroll, and is static with `prefers-reduced-motion`;
- base font sizes of 150% and 200% do not break layout;
- `css/*.css` contains no `px`;
- replacing `data.js` through the editor produces a valid file and correct `git diff`.
