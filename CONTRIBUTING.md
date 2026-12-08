# Contributing to Waterstop Batam

Thanks for helping improve the Waterstop website. Good first contributions include accessibility fixes, clearer translations, broken links, and reproducible bugs. Open an issue before a large redesign, new dependency, or change to prices, claims, contact details, or business information.

## Run locally

Use the versions in [`.prototools`](.prototools): Bun 1.4.4 and Node.js 26.13.0. If you use [Proto](https://moonrepo.dev/proto), run `proto use` from the repository root before setup.

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://localhost:4321`. Local development needs no production credentials. Fork the repository, create a branch from `main`, and open a pull request back to `main`. Use a short Conventional Commit message such as `fix: keep the catalogue usable without WebGL`. See the [README](README.md#what-you-will-change-most-often) before changing shared data.

## Before opening a pull request

```sh
bun run typecheck
bun run lint
bun run build
bun test scripts/structured-data.test.mjs
```

For visible changes, check the affected pages at mobile and desktop widths. Check all three locales when touching translated copy, route structure, or shared UI:

| Locale | Homepage | Catalogue |
| --- | --- | --- |
| Indonesian | `/` | `/produk/` |
| English | `/en/` | `/en/products/` |
| Simplified Chinese | `/zh/` | `/zh/products/` |

- Keep locale files in sync and give each page a correct canonical URL and language alternatives.
- If you change the 3D shelf, check reduced-motion and no-WebGL behavior too.
- Check that quote links contain the intended product and language. Do not send test WhatsApp messages to the store.
- Do not add unverified prices, certifications, ratings, or guarantees. Only submit assets you have permission to use.
- Mention checks you skipped. The optional container/Lighthouse checks require Docker and Chrome; see [QA](README.md#qa).

Include a short summary, reference the issue if there is one, and attach screenshots for visual changes. Make changes small enough to review. Do not include credentials, customer details, or other private information. See [security reporting](SECURITY.md) for sensitive findings.

The repository does not currently carry an open-source license. Public visibility is not a general grant to reuse the code, branding, product photos, or other assets. Discuss substantial submissions with the maintainers first.
