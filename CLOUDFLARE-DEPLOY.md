# Cloudflare deployment

Fieldnote's Cloudflare version uses Workers for the API and static site assets, and D1 for student accounts, progress, question exposures, and first-party usage counts. It creates a new public database; the private local SQLite file and local student records are not uploaded.

## Prepare once

1. Install project dependencies with npm install.
2. Sign in to Cloudflare with npx wrangler login.
3. Create the durable database with npx wrangler d1 create fieldnote-cds.
4. Copy the returned database ID into cloudflare/wrangler.jsonc, replacing SET_AFTER_CREATING_D1.
5. Generate the question migrations with npm run build:cloudflare-seed.
6. Apply schema and question bank using npm run migrate:cloudflare.
7. Store a long, private owner token with npx wrangler secret put CDS_ADMIN_TOKEN --config cloudflare/wrangler.jsonc.
8. Store a separate random analytics salt with npx wrangler secret put CDS_ANALYTICS_SALT --config cloudflare/wrangler.jsonc.
9. Publish with npm run deploy:cloudflare.

Wrangler prints the public workers.dev URL after deployment. The app fills in that URL for its canonical links and sitemap automatically.

## Verify the generated D1 data locally

Run node scripts/verify-cloudflare-seed.mjs. It applies every migration to a temporary in-memory SQLite database and checks the question count and answer/options structure.

## Free-plan limits

Cloudflare D1's free plan has daily query and storage limits. If the account exceeds its included daily row-read or row-write amount, D1 requests can fail until the daily reset. Review current limits before inviting a large student audience.
