# Development setup

Requires Node.js 24 or later. pnpm comes with `corepack enable`.

| Command                               | Purpose                                  |
| ------------------------------------- | ---------------------------------------- |
| `pnpm dev`                            | Development server                       |
| `pnpm build`                          | Production build in `apps/web/dist`      |
| `pnpm lint`, `pnpm typecheck`         | Static checks                            |
| `pnpm test`                           | Unit and reference tests of all packages |
| `pnpm test:e2e`                       | Browser tests; run `pnpm build` first    |
| `pnpm data:manifest`, `data:validate` | Update checksums, check calendar data    |

Browser tests use the installed Microsoft Edge locally and Chromium in CI (`CI=1`).

## Deployment

The workflow `deploy.yml` publishes `main` to GitHub Pages. Start it by hand under Actions, or with
`gh workflow run deploy.yml`. Set up once:

1. Repository settings → Pages → Source: **GitHub Actions**.
2. Repository settings → Pages → Custom domain: `rojan.1irani.com`, then enforce HTTPS.
3. DNS: a `CNAME` record for `rojan` pointing to `www1saeed.github.io`.

The website expects to be at the root of a domain. Set `BASE_PATH=/rojan/` for the build if it is below a path, and
`url` in `config/brand.json` to its address.

`pnpm build` also writes the pages for search engines (see `docs/architecture/pages.md`); `vite build` alone does not.
