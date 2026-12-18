# Tabcade

A free browser arcade with games from Playgama, the open-source Freedoom web build, and a locally hosted copy of 2048. The discovery catalog links to community indie games on the developers’ own sites.

**Add your games:** each game is a YAML file in `games/<your-name>/`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run locally

```bash
npm install
npm run dev     # http://localhost:4321
npm run build   # validates every manifest and builds the static site into dist/
```

Built with Astro; deployed as static assets on Cloudflare Workers.

The arcade entries live in `src/arcade.ts`. Set `PUBLIC_PLAYGAMA_CLID` in the build environment once the Tabcade partner account is ready. Astro adds this public partner identifier to the Playgama embeds so that Playgama can attribute traffic. AdSense is a separate integration.

To test shared library links locally, build the site and run the Worker with local D1:

```bash
npx wrangler d1 migrations apply tabcade --local --persist-to .wrangler/tabcade-preview
npx wrangler dev --local --port 4330 --persist-to .wrangler/tabcade-preview
```

### Tabcade Originals

The daily triathlon links Where’s the Cat from 402?, Last Metro and Pocket Pilot. Completed rounds are local to the browser and the selected date. Shared results include a dated invitation. Cat practice uses separate, untimed puzzles. Grab That Coin includes six tour tables, six bonus layouts with winning replays and the last six locally proven creations. These games default to English. The Portuguese player passes `?lang=pt`.

Pocket Pilot uses 99 cities from [Natural Earth populated places](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-populated-places/) and a quantized [land layer](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). Both are bundled locally. See [data terms](https://www.naturalearthdata.com/about/terms-of-use/). Distances use a spherical Earth with a radius of 6,371 km. Changes to city order, route generation or puzzle rules need versioning to keep dated invitations and saves valid.

Run `npm test` for route and replay checks. With Playwright and the local preview running, `node scripts/check-triathlon.cjs` plays the three games and checks the dated invitation in both languages. Use the same `CHROME_PATH` and `TABCADE_PORT` options as the library suite.

### Grab That Coin · duels and review

A V2 invitation carries the geometry and a winning velocity in its URL fragment. Both players can play at different times. Each client replays the shot at 120 physics steps per second. Fewer steps to reach the coin wins. Aiming time, retries and rendering speed do not affect the score. Sharing a rematch uses the new shot. Old V1 invitations keep their original rules. This is a friendly challenge and the solution can be recovered from the link.

Apply migrations through `0004_coin_tables.sql` before releasing the Worker. Only an explicit submission sends a layout for review. POST to `/api/coin-tables` accepts a V2 proof up to 22 bytes. The Worker replays it and checks for matching layouts, including official tables. Intake is capped at 50 new layouts per UTC day and 100 pending overall. These are global pilot limits. The Worker uses separate approximate limits per connecting IP and Cloudflare location. Allow 10 table submissions per minute, 120 library requests per minute and 120 combined gallery reads and game events per minute. Check namespace IDs 74101 and 74102 for account conflicts and calibrate for shared networks before release. GET returns the 12 most recently approved layouts.

Review requires Wrangler and D1 access. The public API cannot approve submissions. Use the local preview above and run the following from the repository root. Replace 1 with the ID returned by the list.

```sh
node scripts/review-tables.mjs --local pending
node scripts/review-tables.mjs --local approve 1
node scripts/review-tables.mjs --local approved
node scripts/review-tables.mjs --local reject 1
```

Play the printed link locally. Check for readable geometry, meaningful variety, solvability by touch and a fair target. Rejecting an approved entry removes it from subsequent gallery requests. Direct invitations remain playable. The script uses `TABCADE_D1_PATH` for custom local persistence and `TABCADE_PORT` for local links. The explicit `--remote` target operates on live D1. A remote approval changes the public list immediately.

Run `node scripts/check-duels.cjs` with the same Playwright settings as the library suite. On a fresh disposable D1, set `TABCADE_TEST_SUBMIT=1` for one run, approve the fixture locally, then set `TABCADE_TEST_APPROVED=1` for the next run to test the gallery, API recovery, keyboard and legacy links. The fixture must be the newest approved table.

### Interpreting the pilot

The V2 client counts each event at most once per page load. For invitations, compare `shot / open` under source `challenge`. Compare `retry / miss`, `win / shot` and `invite / win` by first-shot source. A retry, win or invite must refer to the same layout as that first shot. The invite counter records a button press, even if the user cancels sharing. Legacy players have fewer events. Automated checks, repeat visits and date boundaries can affect these ratios.

These daily totals cannot measure unique players or retention. For a future opt-in experiment, randomize eligible new players before play, keep assignment consistent and honor incoming invitations in both groups. Compare the share of each group that plays again on days 1 and 7 after first play. Check first-shot completion and time to play for regressions. Evaluate invitation and gallery changes separately. With limited traffic, start with moderated playtests.

### Private metrics snapshot

After migration 0004, run `node scripts/metrics.mjs --local` from this repository with the local preview database. Set `TABCADE_D1_PATH` to the same directory passed to Wrangler with `--persist-to`. A separate explicit `--remote` option queries the live database using the operator's Wrangler access. Use only with authorized D1 access. Both modes issue a single read-only aggregate query. Keep Wrangler credentials outside the site.

The command creates a new offline HTML file under `~/reports/Tabcade-Privado`, requesting owner-only permissions on Unix. No server route is installed. The report contains counts for Grab That Coin over 7 and 28 calendar days (UTC, including today), current submission states and aggregate nonempty library and favorite counts. There are no player IDs, library links, individual favorite lists or table replays. Keep reports outside public and shared storage. Generate a new file to refresh the figures.

### Release checks

Run `npm test`, `npm run build` and `node scripts/check-build.mjs`. The last command verifies sitemap coverage, language alternates, private and archived pages, local asset paths, library IDs and ad separation. The two CI workflows also run it. Use `node scripts/check-player.cjs` with Playwright and axe-core on disposable local D1 to check landscape controls, blocked partner frames, reload and favorites. This test blocks external requests. It cannot validate the partner's actual content or ads.

### Classics and discovery

Star Pairs and Tile Shift share the classic board with Minesweeper and Nonogram. Run `node scripts/check-discovery.cjs` with the same Playwright settings to test catalog filters, bilingual search, random selection, undo, wins and stored records. Set `TABCADE_SHOTS` to an existing directory to capture the three viewport sizes.

### Editorial review

Run `npm run curate` and open [the local dashboard](http://127.0.0.1:4491/). The dashboard is separate from the public build. A decision writes local files immediately. Review the diff and rebuild to see the new selection. Do not put private notes or credentials in these files.

**Local cover review**

To compare shortlisted covers on the site, run `node scripts/preview-covers.mjs` and then `npx wrangler dev --local --ip 127.0.0.1 --port 4484 --assets .cover-review/preview --persist-to .wrangler/tabcade-preview` with the local database prepared as above. Rebuild after changing the shortlist. Keep this directory private. The normal release build uses only the covers committed with game manifests.

Run `npm run covers` to check social images for listed indie games and queued submissions. Run `npm run covers -- --screenshots` with Playwright available through Node and optionally `CHROME_PATH` to capture missing previews in sandboxed Chromium. Append `--slow --only developer/game` for a slower retry. Successful previews are cached under `.cover-review/`, separate from public builds. Remove a candidate's JSON and WebP to recapture it. The collector only reads external sites when explicitly invoked.

Use [the local gallery](http://127.0.0.1:4491/capas) to inspect sources and hide or restore unusable images. A social card or screenshot is a candidate only. Confirm permission for the artwork before copying the WebP into `games/developer/game.webp` and adding `cover: game.webp`, `coverCredit`, `coverSource` and any applicable `coverNotice` under `/licenses/` to the manifest. Keep the credit and notice with the asset. Approving a game in the queue keeps its proposed cover private. Run the build and check the listing in both languages.


The Show HN job screens page metadata for free browser access and gameplay. A match is a heuristic, not a playtest. Uncertain pages go to `editorial/queue.json`. Transient errors get up to three attempts across scans. The review panel lists existing indie entries too. Test touch, keyboard, load time, feedback, replay value and ads. Confirm the author, destination, and permission for any supplied artwork. Only choose “Destacar” for a tested game scoring at least 80/100. Featured picks take precedence over the original shortlist, with at most five on the home page.

Approving a queued game creates its manifest. Rejecting a queued game removes it from the queue. Flagging an existing game excludes it from the spotlight and keeps its existing listing. “Ocultar do catálogo” removes a listing from discovery and the sitemap at build time. Existing bookmarks and direct URLs are preserved, with an archive notice and noindex on the listing. Approve again to restore it. Decisions live in `editorial/reviews.json`. No dashboard action pushes changes or contacts a developer.

### Library sync

Run `npm test` for the state and SQLite migration tests. For the optional browser suite, use a disposable local D1 as above and run `node scripts/check-library.cjs` in a second terminal with Playwright available to Node. Set `CHROME_PATH` to use an installed Chrome executable or `TABCADE_PORT` for a different local port. The script creates synthetic libraries on loopback.

- The shared link remains `/library#k=…` or `/pt/library#k=…`. New pages send the key as a bearer token to `GET` and `PATCH /api/library`. Keep links and authorization headers out of logs. Anyone holding a link can read and modify its favorites.
- Each device stores the confirmed snapshot and an ordered queue of explicit save/remove actions per library. Web Locks coordinate tabs when available. A page refresh, return to the tab, reconnection or manual refresh reconciles the active library. There is no background polling. Other libraries remain on that browser and resume pending work when selected. The link panel can disconnect the current library after pending writes and recovery are resolved. Save its link first. Disconnecting removes the local copy and leaves the remote library and any existing links usable.
- PATCH accepts a revision, a random batch token and up to 500 pairs of game ID and desired membership. Conditional SQL writes protect concurrent edits. On 409 the browser applies queued changes to the returned snapshot and retries up to five attempts. For the same game, the last accepted action wins. The last 64 tokens per library protect against duplicate delivery after lost responses. The body limit is 80,000 bytes and the resulting library limit is 500 IDs.
- Apply `0003_library_revisions.sql` before releasing the new Worker and assets together. Existing rows start at revision 1. Legacy GET remains readable. Unconditional legacy PUT returns 428 so old pages keep their local dirty flag. Reload to review the old copy in My library. Missing games can be recovered explicitly. Old removals must be checked manually because the old format provided no edit history.
- A rollback must retain conditional writes. Reinstating the original unconditional PUT handler would bypass the revision check.

The [Freedoom screenshot](https://freedoom.github.io/screenshots.html) is distributed under its [BSD 3-Clause license](public/licenses/freedoom.txt). The [external player](https://github.com/danborden1/doom-web) documents the corresponding engine source and game data.

The 2048 player in `public/arcade/2048` uses [Gabriele Cirulli’s original implementation](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) under its [MIT license](public/licenses/2048.txt). Tabcade adapts the layout for the player frame and uses separate browser storage keys for the board and best score.

### Indie artwork

Creator-supplied covers take precedence over editorial illustrations. The latter are interpretations of each game's theme, not screenshots. The local shortlist under `.cover-review/` is excluded from the normal build and Git. The two versions of the image policy and the link to request a change are in the About page under `#artwork`.

The illustrated WebP covers in `src/assets/indie` combine Tabcade lettering and backgrounds with [Twemoji v15.1.0](https://github.com/jdecked/twemoji/tree/v15.1.0) by Twitter, Inc. and contributors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Icons were scaled, rotated, shadowed and arranged together. Each entry in `editorial/artwork.json` pairs a display title with two Unicode characters identifying the corresponding source SVGs by hexadecimal code point. To regenerate, use Playwright with Chrome, the pinned release's SVG directory and `node scripts/render-artwork.mjs /path/to/twemoji/assets/svg`. Review the rendered images before committing. Builds use the checked-in WebPs directly.
