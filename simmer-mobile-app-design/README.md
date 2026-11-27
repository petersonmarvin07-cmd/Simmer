# Simmer — hands-free home cooking

Vanilla-JS port of the Simmer mobile-app design, made fully functional as a
Perchance generator.

## Files

- `main.pjs` — plugin imports (`generateText`, `superFetch`, `kv`) + `$meta`.
- `index.html` — app shell (fonts, stylesheet link, mount point, scripts).
- `src/styles.css` — the full Simmer design stylesheet (ported verbatim).
- `src/seed-data.js` — built-in recipe catalogue, folders, groceries
  (extracted from the original design).
- `src/app.js` — the whole app: rendering, navigation, cookbook, meal plan,
  grocery list, cook mode (timers, voice, TTS), and import flows.

## What "fully functional" means here

- **Discover** — fridge-ingredient matching + tag filters over the catalogue
  and every recipe you add.
- **Import a link** — fetches the page with `superFetch`, understands
  Recipe JSON-LD when sites provide it, otherwise asks the AI to read the
  page text and return a structured recipe.
- **Scan a recipe card** — sends the photo to the AI (vision) which
  transcribes it into a structured recipe.
- **Create with AI** — generates a real structured recipe from a craving,
  honouring what's in your fridge.
- **Cookbook** — save recipes, create/rename/delete collections, add and
  remove recipes from them. Everything persists.
- **Meal plan** — weekly + festive menus, persisted.
- **Grocery list** — built from the meal plan (or saved recipes), with
  check-offs, "have at home" flags, manual items, and quantities aggregated.
- **Cook mode** — step-by-step guidance, per-step timers with an audible
  chime, serving scaler, ingredients drawer, hands-free voice commands,
  and read-aloud steps. Finished dishes can be photographed into the
  community table.
- **Persistence** — state is saved to `kv-plugin` (per-user IndexedDB) with
  a `localStorage` mirror, and restored on load.
