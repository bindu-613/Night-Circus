# The Night Circus — Project Brief

## 1. What are we actually building? (Scope)

A portfolio website for a fictional café, **The Night Circus**. It opens on a landing page with the café's name. One click shatters the landing page like glass and shows the menu categories. Choosing a category opens a horizontal, catalogue-style gallery of that category's items.

**Purpose:** a portfolio piece. It isn't a live business site, so there is no ordering, booking or backend.

## 2. What's the smallest and simplest version worth shipping?

### User flow

1. **Landing page.** The Night Circus wordmark on Midnight Ink, with a quiet prompt to click (for example, "Step inside").
2. **Glass shatter.** Clicking the landing page breaks it into shards that fall away and show what's behind it.
3. **Categories.** The menu categories (for example, Coffee, Tea, Pastries, Late Night) are laid out as choices.
4. **Item gallery.** Choosing a category opens a horizontal, image-led catalogue:
   - one full panel per item, with an image, name, short description and price
   - when you move past an item, its panel turns translucent, as if it fades into the dark
   - a way back to the categories
5. **Footer.** Opening hours, location and contact details or social links. These are placeholders because the café is fictional.

### Navigation

- **Phones and tablets:** swipe sideways through the items.
- **Laptops and desktops:** arrow buttons on the left and right edges. They should match the mood, for example thin brass hairline arrows or chevrons in Cinzel style that glow softly on hover. The keyboard arrow keys also work.
- All one page, with no separate web address for each item or category.

### Accessibility

- If the visitor's device is set to reduce motion, a simple fade replaces the glass shatter and the translucency effect.
- The arrow buttons and category choices work with a keyboard and have readable labels.

### Out of scope for this version

- Serverless functions or any backend
- Online ordering, reservations, contact forms
- A separate web address for each item or category
- The final logo or emblem (to be decided later)

## 3. What are we building this with?

- **Frontend:** React (built with Vite), with HTML and CSS
- **Glass shatter:** the real landing page is cut into shard shapes with CSS `clip-path` and animated with the browser's Web Animations API. It matches the page exactly (a canvas would have to redraw the text), needs no 3D library, and runs smoothly on phones.
- **Menu content:** a local JSON file (`menu.json`) of categories and items, edited by hand
- **Hosting:** Render, as a static site

## 4. Look and feel

Defined in:

- `brand-identity.md`: wordmark, fonts (Cormorant Garamond, Cinzel, EB Garamond), voice
- `colour-palette.md`: colours, design tokens, how much of each colour to use, contrast notes
- `mood-board.md`: mood, visual references, textures

Key rules to carry into the build:

- Mostly night tones (about 70% Midnight Ink, Tent Canvas and Witching Violet) with bone-coloured text.
- Spider Lily red appears **once per screen**, as a mark and never as a fill.
- Copy whispers and speaks to the visitor as "you". No exclamation marks and no hard selling.
- The shatter fits the "frosted glass / ice garden" texture on the mood board.

## 5. Open items

- Logo and emblem: to be decided later. Use the text wordmark until then.
- Menu content: categories, items, prices and images for `menu.json`.
- Images: source or generate photos for the items in a style that fits the monochrome, candlelit mood.
