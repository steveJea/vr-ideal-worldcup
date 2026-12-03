# Deploy the VR world cup

This project is a static site plus one Cloudflare Worker. The Worker serves the pages, the per-heroine link preview at `/r/:id`, and the global #1 ranking API.

The live site is `wcup.mbbs.kr`, served by the Worker named `vr-ideal-worldcup`. That hostname is attached in the Cloudflare dashboard (Workers custom domain). Do not add a `routes` or `custom_domain` entry for that host in this repo.

`wrangler.jsonc` is the live config (Worker name, D1 database id, the same public vars the live Worker already uses). No API tokens or login secrets belong in the repo. `wrangler.preview.jsonc` is only for a temporary preview Worker named `vr-wcup-preview`.

## Channel links

Edit only `js/config.js`.

- `channels`: each item needs `id`, `label`, and `url`. An empty `url` hides that channel. If every url is empty, the official-channel section stays hidden.
- `kakaoJsKey`: leave empty. The KakaoTalk button stays hidden and the Kakao SDK is not loaded. Put a Kakao JavaScript key here later and the result screen shows 카카오톡. The phone share sheet can already offer KakaoTalk without that key.
- `publicOrigin` and `apiBase`: leave empty so links and the ranking API use the site the visitor is on.

## What the ranking stores

D1 database `vr-wcup-ranking`, binding `DB`. Migration: `migrations/0001_init.sql`.

Tables:

- `open_runs`: random run id issued when a tournament starts, plus a timestamp.
- `counted_runs`: that run id after one successful finish. The same run cannot increment again.
- `heroine_wins`: heroine id and win count.
- `rate_buckets`: short-lived counters keyed by a hash of the connection address. The address itself is not stored.

A finish counts only when the run is at least `MIN_RUN_MS` old (default 2500). Defaults are 30 new runs and 40 finishes per hour for one address hash. If the API cannot be reached, the tournament still finishes on the phone.

Character ages stay in `VR_DATA.csv` and are removed before the catalog, the page, the share card, the ranking, and link previews are built.

## Image cache version

Portrait, link-preview, and related asset URLs include `?v=...` so a visitor's browser does not keep a 30-day copy of an old picture. After you change images, edit one value and deploy:

- `js/asset-version.js` → `ASSET_VERSION`

The Worker fills `?v=__ASSET_V__` in `index.html` and `memory.html` with that same value, and `portraitUrl` / `ogImageUrl` / share pages use it too. Query strings are part of the cache key. They do not change which file is served; the Worker looks up assets by path (for example it probes `/img/og/<id>.jpg` with no query).

## Live deploy

From this repo, with Wrangler 4.102 or newer, and credentials that can edit the `vr-ideal-worldcup` Worker:

```sh
npm install
npm run deploy
```

That rebuilds `data/catalog.json` and `img/og/*.jpg`, then runs `wrangler deploy` with `wrangler.jsonc` (the live Worker and the live D1 id).

## Preview on a phone

```sh
npm install
npm run deploy:preview
```

`deploy:preview` uses `wrangler.preview.jsonc` and `wrangler deploy --temporary`. It does not update `vr-ideal-worldcup` or `wcup.mbbs.kr`. Wrangler prints a `*.workers.dev` URL and a claim URL. Open the workers.dev URL on a phone. Claim the temporary account within 60 minutes if the deployment should be kept; otherwise Cloudflare deletes it. The claim URL is a secret for the site owner.

The preview Worker name is `vr-wcup-preview`. The first preview deploy creates a separate D1 database when `database_id` is omitted. After that, apply the migration to that preview database:

```sh
npx wrangler d1 migrations apply vr-wcup-ranking --remote --config wrangler.preview.jsonc
```

Local check:

```sh
npm run catalog
npm run og:home
npx wrangler d1 migrations apply vr-wcup-ranking --local
npx wrangler dev
```

Open `http://127.0.0.1:8787`.

## If deploy cannot log in

Nothing in this repo can authenticate to the owner's Cloudflare account by itself. Either:

1. Use the temporary deploy above and claim it, or
2. On the owner's machine run `npx wrangler login`, or create an API token with Workers Scripts edit and D1 edit, export it as `CLOUDFLARE_API_TOKEN`, then run `npm run deploy:preview` without `--temporary` by calling `npx wrangler deploy`.

Link previews for a finished result need the generated JPEGs. `npm run og` writes `img/og/<id>.jpg`. Those files are gitignored and must be generated before deploy. If a JPEG is missing, `/r/:id` falls back to the portrait WebP. The site default preview is the approved `img/teaser/og.jpg`, not a generated file.

The title screen uses the approved portrait `img/teaser/title.webp`. The default link preview is the approved file `img/teaser/og.jpg` (1200×630). A finished result still previews that winner at `/img/og/<id>.jpg`. Nothing in the ranking API prefers 임유리; the board is only real win counts. Asset URLs use `?v=` plus `ASSET_VERSION` from `js/asset-version.js`.
