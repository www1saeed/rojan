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

All URLs are relative, so the app also runs below a project path without a custom domain.
