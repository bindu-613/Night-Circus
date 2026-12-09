# The Night Circus — Build Stages

Each stage is small and ends with something you can see in the browser. Finish one stage before starting the next.

Content comes from `cafe-menu.md`. Images come later, so each item uses a styled placeholder panel for now.

---

## Stage 1: Project setup
- Create a React project with Vite.
- Load the three fonts and add the colour tokens from `colour-palette.md` as global CSS.
- Set the page background to Midnight Ink.

**Done when:** a blank dark page in the browser shows one line of text in Cormorant Garamond.

## Stage 2: Menu data
- Turn `cafe-menu.md` into `src/data/menu.json`: 5 categories (name, subtitle) and their 4 items each (name, description).
- Add a `price` field and an `image` field to every item, both empty for now.

**Done when:** the page shows all 20 items as a plain list read from the JSON file.

## Stage 3: Landing page
- Full-screen wordmark: "THE", "Night Circus", the brass dividers with the spider lily, and "LE CIRQUE DES RÊVES".
- A quiet "Step inside" prompt.
- Clicking switches to the categories with a plain cut. The shatter comes later.

**Done when:** the landing page matches `brand-identity.md`, and a click moves you on.

## Stage 4: Categories screen
- Show the 5 categories with their subtitles, using Cinzel labels and brass hairlines.
- Clicking a category opens that category's items (a plain list is fine for now).
- Add a way back from the items to the categories.

**Done when:** you can go from the landing page to a category and back.

## Stage 5: Horizontal item gallery
- One full-width panel per item, snapping into place as you scroll sideways.
- Each panel shows a placeholder image, the name, description and price.
- Swiping works on touch screens.

**Done when:** you can swipe through all 4 items of any category on a phone-sized screen.

## Stage 6: Arrows and keyboard
- Brass hairline arrows on the left and right edges on laptops and desktops, hidden on touch screens.
- The left and right arrow keys move between items.
- Hide or dim the arrow at either end of the gallery.

**Done when:** you can move through the gallery on a laptop without a trackpad.

## Stage 7: Translucent past items
- Panels you've moved past fade to translucent, as if into the dark.

**Done when:** the effect looks smooth while swiping and while using the arrows.

## Stage 8: Glass shatter
- When the landing page is clicked, cut it into glass shards (CSS `clip-path`) that crack from the click point and fall away to show the categories.
- If the visitor's device is set to reduce motion, use a simple fade instead.

**Done when:** the shatter plays smoothly on a laptop and a phone, and the fade works when reduced motion is on.

## Stage 9: Footer
- Placeholder opening hours ("Opens at nightfall · Closes at dawn"), location and social links.
- Shown on the categories screen.

**Done when:** the footer is visible and readable.

## Stage 10: Polish and accessibility
- Check the copy against the brand voice: whispered, "you", no exclamation marks.
- Check there is only one red spider lily on each screen.
- Keyboard focus is visible and every button has a readable label.
- Check the layouts on phone, tablet and laptop sizes.

**Done when:** you can use the whole site with only a keyboard, and nothing looks off-brand.

## Stage 11: Deploy
- Push the project to GitHub.
- Create a static site on Render that builds from the repository.

**Done when:** the site works at a public Render link.

---

## Later (not in these stages)
- Item images
- Real prices
- Logo and emblem
