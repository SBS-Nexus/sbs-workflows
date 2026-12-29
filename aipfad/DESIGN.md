# Design

## Subject, audience, job

AIPfad teaches AI literacy precisely — how tokens, context windows, prompts, and terminals actually work — to a DACH professional audience (developers, product people, governance/compliance staff, technical founders) who are often skeptical of AI-hype marketing. The landing page's one job: convince that reader in the first screen that this is a precision instrument, not a sales page, and get them into the placement or the path.

## Shared ground, own voice

Since roadmap E3 (decided 19.11.2026, see `docs/PRODUKT-ROADMAP.md` in the repository root) the hub, PythonPfad, SQLPfad and AIPfad stand on one design: the **Learning OS** of the hub (`lernpfade/src/styles/learning-os.css`). That means one neutral scale (paper `#f2f2e9` to ink `#0b0e0e`, moss and grey-green for secondary text and rules), a dark ink band at the top of the landing page and beside the sign-in form, and one serif italic accent line in mint to lime inside the hero headline. Before, AIPfad had a warm brownish paper scale and the siblings an indigo one; side by side they looked like three neighbouring products rather than one platform.

What stays AIPfad's own is everything that carries the point of view "precise, hands-on": 23 self-drawn module signs, seven topic colours, amber `signal` as the only action colour (and the colour of the single light cone in the hero band — petrol at SQLPfad, blue at PythonPfad), `wire` for dependencies only, lists instead of card grids where nothing needs to be compared, and the working tokenizer as the hero's thesis.

## Token system

**Color** (full ramps in `src/app/globals.css` `@theme`; here the anchor values):

| Token                                       | Hex                               | Role                                                                                                                                                                                                                  |
| ------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ink-50`                                    | `#f2f2e9`                         | Page background — Learning OS paper, the same value as in the hub and the sibling apps; not screen-white                                                                                                              |
| `ink-900`                                   | `#151b19`                         | Primary text and raised dark surfaces — Learning OS ink; `ink-950` `#0b0e0e` is the hero band and the dark-mode page                                                                                                  |
| `signal-500`                                | `#b45309`                         | The one brand accent — burnt amber/ochre. Buttons, links, active states, highlighter-style emphasis. Chosen specifically to not be the purple/blue "AI gradient" default and to differ from the siblings' blue accent |
| `wire-500`                                  | `#24618f`                         | Reserved _exclusively_ for the Context Graph's connective lines and prerequisite indicators — one color, one job, so a "wire" always means a dependency relationship, nowhere else                                    |
| `success-500` / `caution-500` / `alert-500` | `#16794a` / `#8a6d00` / `#a32419` | Semantic feedback (passed / needs review / dangerous or failed) — deliberately distinct hues from `signal` so brand-accent and grading-feedback are never visually confused                                           |

**Topic colours (since 22.12.2026)**: 23 modules belong to seven topic fields (`src/domain/design/themenfelder.ts`). Each field owns one of the shared module colours, set as `--akzent` / `--akzent-weich` on the element that opens the area. The rule is strict: a topic colour means _place_ ("you are here"), amber means _action_ ("you can do something here"). Buttons, action cards and progress bars therefore stay amber inside a purple or green lesson. Contrast for every pair is computed in `tests/unit/themenfelder.test.ts`.

Dark mode inverts the ink scale (paper → near-black `ink-950`, ink → `ink-50`) and lightens `signal`/`wire` shades for contrast; it is not a separate "neon on black" identity, just the same instrument under different light.

**Type**:

- **Headings, navigation, body — IBM Plex Sans.** Until 22.12.2026 headlines were set in Plex Mono. Seen over 106 lessons that read as "terminal" even where the topic is responsibility or governance, and long German compounds broke badly on phones. The learning stage (`docs/LERNERLEBNIS.md` in the repository root) moved all headings to Sans.
- **IBM Plex Mono — what is monospace in real life**: tokens, terminal commands, JSON, step numbers, and the small uppercase label above a page title. Never for running text or headings.
- Both self-hosted (`src/app/schriften/`, copied from the already-vendored, properly licensed PythonPfad assets — same OFL-licensed IBM Plex family, no new external asset).

**Layout**:

- No hero-plus-three-feature-cards template. The landing page opens with a short, confident claim directly above a _real_, functioning miniature of the Tokenizer Lab — an actual sentence breaking into labeled token chips — because that piece of UI **is** the product's thesis (exact mechanics, not hand-waving).
- Section rhythm uses hairline dividers and generous whitespace; "what you'll learn" renders as one row per topic field, with the field on the left and its modules, each with its sign, on the right. Cards are reserved for places that genuinely need visual separation (module previews, lesson cards in the library).
- Radii follow the platform components: `--radius-sm` 6px, `--radius-md` 12px, `--radius-lg` 20px. One family of corners for shared and own surfaces.
- Overviews stay short: only the current module is open, everything else is one tap away (`/pfad`, `/lernen`).

**Platform components (LP-03A–C)**: Shell, badges/callouts and — since LP-03C — buttons, cards, progress bars, empty and error states come from the shared Lernpfade contracts (`docs/learning-shell/`, `docs/learning-feedback/`, `docs/learning-components/`). They keep AIPfad's amber accent (`data-lp-app="ai"`) but use the platform geometry (control radius 0.875rem, card radius 1.25rem, tactile bottom edge that sinks when pressed) and the product sans for labels.

**Learning stage (since 22.12.2026)**: a lesson opens on a soft field of its topic colour with the module sign, the module link and a tappable step bar (Idee, Beispiel, Aufgaben, Rückblick). Worked examples are revealed step by step, with "Alles zeigen" always beside it. Answers are cards that give way when pressed; sorting takes one tap per row. The end of a lesson stamps the module sign and offers the next lesson and the matching lab.

**Module signs**: 23 two-tone glyphs on a 48 grid, built from a few basic shapes (`src/components/ui/modul-zeichen.tsx`). Three states: dashed outline (open), tinted (started), solid (finished). They are the playful motif, and they are functional: they identify a module everywhere and fill up on `/fortschritt`. They are always decorative for assistive technology; the name stands beside them.

**Signature**: the **Context Graph** — a real, data-driven DAG of the actual taught concepts (Terminal → Dateien → Tokens → Context Window → Nachrichtenrollen → Prompting), laid out with the level-layering algorithm shared with PythonPfad's Wissenslandkarte (SVG connective lines in `wire-500`, real link nodes for keyboard/AT access — never `<text>` inside the SVG). It appears in miniature on the landing page. The full map under `/wissenslandkarte` is ordered by topic field since 24.12.2026: 196 concepts with 312 lines are unreadable as one web, so the page shows the seven fields as a landscape and draws relations only for the one concept in view (what it builds on, where it leads). It is functional, not decorative: every node links to the real concept.

## Self-critique against generic AI-design defaults

- Not cream-background + high-contrast-serif + terracotta: the display face is a plain grotesque, not a display serif. The one serif is the Learning OS accent line — a single italic phrase per hero headline, shared by the whole platform, never in body text, navigation or controls.
- Not near-black + single neon accent: the page is light-mode-first paper; only the hero band and the sign-in side panel sit on ink, with one soft amber light cone and no glow on text. Dark mode is a controlled inversion, not a separate "hacker" identity. Mint and lime appear only inside the accent line.
- Not broadsheet/newspaper hairlines-and-zero-radius: hairline rules are used, but the display type is a sans (not a masthead serif), corners are soft, and the motif is a set of building-block signs, not newsprint columns.
- No purple/blue AI gradient, no glassmorphism, no bento grid, no generic icon tile per heading (module signs identify a module, they never decorate a heading), no sparkle iconography for "AI," no card-for-everything, no stock robot/brain art, no decorative neural-network background.

## Motion

One orchestrated moment on load: the hero sentence's tokens visually separate into labeled chips (the same interaction the Tokenizer Lab teaches). Inside the app, two moments answer an action once: a revealed step fades in, and the module sign lands like a stamp when a lesson is finished. Everything else is quiet — subtle hover states (underline-offset shift, color shift), no scroll-triggered cascades, no idle looping animation. `prefers-reduced-motion` disables the load sequence entirely; the tokens render already-split.

## Accessibility

WCAG 2.2 AA contrast for all text/background pairs in both themes (verified per-pair, not assumed from the ramp). Focus is always visible (`:focus-visible`, 2px `wire` outline, never removed). Every callout/feedback state pairs color with an icon and text label, never color alone. Context Graph nodes are real links in document order, not SVG-only shapes.
