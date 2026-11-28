# Mad Biscuit

A cheerful biscuit matching game in plain HTML, CSS and JavaScript. No framework, runtime dependencies, account, or backend. The palette and monospace interface follow the adjacent `federalist-papers` project.

## Run locally

Requires Node.js 22 or newer and pnpm 10.28.2.

```sh
cd mad-biscuit-game
pnpm install --offline
pnpm dev
```

Open **http://localhost:5173**. Use an HTTP server rather than opening `index.html` directly, because the JavaScript uses ES modules. A different port is available with `pnpm dev --port 5174`.

```sh
pnpm test       # Node's built-in test runner
pnpm build      # Create the self-contained dist/ directory
pnpm preview    # Serve dist/ on localhost:5173
```

The build can be hosted on any static web server. All assets and scripts are local; no external fonts, CDNs, analytics, or API keys are used. Keep `pnpm-lock.yaml` in version control.

## Deploy to Cloudflare Pages with GitHub Actions

The workflow in `.github/workflows/deploy.yml` installs the pnpm version from `package.json`, runs the tests, builds the site, and verifies that all biscuit pictures are in `dist/` before deployment. It uses Node.js 24.

- Pull requests targeting `main`: test and build only, without Cloudflare credentials.
- Pushes to `main`: test, build and deploy `dist/` to production.
- **Actions → Test and deploy to Cloudflare Pages → Run workflow**: run manually. Select `main` to deploy; other branches only run checks.

### One-time Cloudflare setup

Create a **Cloudflare Pages Direct Upload project**, for example `mad-biscuit`, with **`main` as its production branch**. This is a Pages project, not a Worker. If you use the CLI, run:

```sh
pnpm dlx wrangler@4 login
pnpm dlx wrangler@4 pages project create mad-biscuit --production-branch main
```

Create a Cloudflare API token with **Account → Cloudflare Pages → Edit** permission, scoped to the account containing your Pages project. Copy that account's account ID as well.

### One-time GitHub setup

Push this repository to GitHub. In **Settings → Secrets and variables → Actions**, add these repository settings:

| Type | Name | Value |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | The Cloudflare API token with Pages Edit permission |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID containing the Pages project |
| Variable | `CLOUDFLARE_PAGES_PROJECT_NAME` | The exact Pages project name, for example `mad-biscuit` |

The account ID must be the **account ID**, not a zone ID. Keep the token in GitHub secrets; no credential files need to be committed. The workflow reports which setting is missing without printing its value.

Once the project and settings exist, commit and push this workflow to `main`, or run it manually from the Actions tab. The deployment URL is printed in the deploy step's log. The workflow deploys the build output only, including all 87 web images; `source-images/` and the sibling `biscuits/` folder are not uploaded. Keep `dist/` gitignored: Actions rebuilds it for every run.

If your Pages project already uses Cloudflare's Git integration, disable its automatic deployments before using this workflow so a push does not trigger two deployment pipelines.

To run the same deployment-file check locally after building:

```sh
node scripts/check-dist.mjs
```

References: [Cloudflare Pages with continuous integration](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/), [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

## Playing

- Choose 6, 7, 8, or 9 pairs on the welcome screen.
- Select a name and its picture, in either order. Selecting another button on the same side changes your choice; selecting it again cancels it.
- A correct match earns one point and increases the streak. A wrong match resets the streak, while keeping earned points.
- Matched pairs stay visible with a checkmark. Once the tin is cleared, open another tin to continue the same score and streak.
- Start over returns to the welcome screen; the next game starts at zero. The best streak is stored in `localStorage` on the current browser and still works as a session-only statistic when storage is unavailable.
- On desktop, names appear in the top rows with compact picture tiles below. On mobile, names and pictures stay in two vertical columns. Similar-looking variants share a visual family and never appear together in a round. Matching pairs start in different positions in the two groups.

## Files

- `index.html`, `styles.css`: responsive screens, cartoon SVG mascot and reference-project colours.
- `app.js`: DOM interaction, feedback, focus, round transitions and best-streak storage.
- `game.js`: independently tested matching and round-selection logic.
- `biscuits.js`: 87 entries with stable IDs, asset paths and visual families.
- `assets/biscuits/`: 512 × 512 WebP game images, approximately 2.2 MB in total.
- `source-images/`: full-resolution clean copies of the eleven biscuits whose original pictures contained lettering.
- `image-edits.json`: built-in image_gen prompt and list of cleaned images.
- `scripts/`: dependency-free local server and static build.
- `tests/`: tests for round selection, scoring, streak resets, input locking, completion and asset coverage.

The original `../biscuits/` library is preserved. All game pictures are AI-generated representations. Embossed biscuit names were removed from eleven game copies using the built-in image_gen tool, then the images were resized and compressed to WebP. The mascot and favicon are editable SVG. Image buttons do not expose biscuit names in their visible captions or accessible labels before a match.

On desktop, the match screen puts branding, scores, progress, feedback, instructions and controls in a left sidebar. On mobile, these form a compact header above the two vertical matching columns. The matching board uses the remaining width and full available height, with compact layouts for smaller or zoomed windows. The welcome screen can scroll on smaller phones. Buttons work with Tab and Enter/Space; the help dialog supports Escape, feedback is announced through a live region, and animations respect reduced-motion preferences. The matching challenge itself is visual.

## Verification

`pnpm test` and `pnpm build` pass. Browser checks covered correct and incorrect matches, round completion, continuing into another round, saved best streaks, help/Escape, and 6- and 9-pair layouts at desktop and phone sizes. The match screen was checked for horizontal and vertical overflow at 1280 × 960, 390 × 844 and 320 × 640.

During development, the agent environment blocked binding a local server port. Browser QA served the same local files through Playwright request interception instead. The normal `pnpm dev` command is intended to run in your local terminal.
