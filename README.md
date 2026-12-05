# Fieldnote â€” CDS Study Companion

A free, original-question study website for CDS aspirants. It includes a Node.js local server with SQLite, a Cloudflare Workers deployment with durable D1 storage, a dated Daily GK workflow, topic analysis, and a private owner analytics dashboard.

## Run locally

Requirements: Node.js 24.15 or newer.

```powershell
npm start
```

Open <http://127.0.0.1:4173>. Student accounts, attempts, question exposures, and site analytics are stored in `data/fieldnote.sqlite`. Do not delete this file if you want to keep local student progress.

The app contains 2,800 original practice questions: 200 in each of 14 study topics, plus the dated Daily GK batch. Each student gets 40 fresh questions per topic session. Questions are not repeated for that student until they have seen that topic's bank. The two 2027 IMA / INA / AFA papers use English, General Knowledge, and Elementary Mathematics; OTA omits Mathematics. The 14 study topics are practice modules, not claims about the number of questions in a real exam paper.

## Student features

- Sign-up and sign-in, with password hashes and HTTP-only sessions
- IMA, INA, AFA, and OTA targets; Mathematics is hidden for OTA
- Timed mixed and topic practice, plus dated Daily GK sessions
- Server-side scoring: +1 correct, âˆ’1/3 incorrect, 0 unanswered
- Answer explanations, original comprehension passages, progress history, and topic-level study recommendations
- A 2027 topic outlook with cited public paper-analysis sources; it reports topic patterns, not exact predicted questions
- Links to UPSC's own question papers and answer keys
- Responsive black-and-white design

## Question content and updates

The built-in practice bank is original Fieldnote material. It is not a copy of UPSC or coaching-company question text. Students can open the source papers and answer keys from the **Paper sources** area, then use Fieldnote's original questions to practise the same skills.

Daily GK is date-stamped and source-linked. New sets are published after someone checks the source facts, answer, and explanation. This repository does not crawl news sites or silently claim to publish a new set every day. The current set is the latest batch included in `content/daily-gk.json`; add the next reviewed set with:

```powershell
$env:CDS_ADMIN_TOKEN = "your-owner-token"
npm run import:daily-gk -- .\path\to\reviewed-daily-gk.json
```

Question imports require matching rights metadata. Do not import third-party or official wording unless you have permission to reuse it. The practice generator scripts create original examples with worked explanations:

```powershell
npm run build:question-bank
```

The scripts write the expanded and advanced banks under `content/`.

## Public paper-pattern guide

The public article is available at `/cds-topic-analysis` and is designed for search indexing. It links its figures to an independent English/Mathematics paper analysis, a separate GK topic count, and the official UPSC archive. Topic labels and historical counts are estimates; the article does not promise that exact questions will repeat.

To enable correct canonical URLs, `robots.txt`, and `sitemap.xml`, set `PUBLIC_BASE_URL` to the final public HTTPS origin, for example `https://study.example.in`. The sitemap lists the public landing page and topic-pattern article. The sign-in workspace and owner dashboard are marked noindex.

## Owner visitor dashboard

Open `/admin` and enter the private `CDS_ADMIN_TOKEN` value configured in `.env`. The dashboard shows unique browsers, page views, student accounts, completed sessions, and active question count. It also accepts an owner-uploaded JSON file for a reviewed Daily GK batch. Analytics uses a first-party random cookie and stores a salted hash, date, route, and view count; it does not store visitor IP addresses or use an advertising analytics service. Cookie deletion or another browser may count the same person as another visitor.

Create a private `.env` from `.env.example`. Keep `.env` secret and out of backups or public repositories. Set `CDS_ADMIN_TOKEN` and `CDS_ANALYTICS_SALT` to long, random values.

## Cloudflare deployment and Google discovery

The Cloudflare Worker serves the site and API from the same HTTPS origin. D1 stores accounts, question exposures, attempts, progress, Daily GK, and first-party visitor counts. Follow [CLOUDFLARE-DEPLOY.md](CLOUDFLARE-DEPLOY.md) to create the database, load the original question content, set private owner secrets, and deploy to a workers.dev URL.

The Cloudflare setup creates a fresh database. It does not upload data/fieldnote.sqlite, .env, or existing local student records. Cloudflare's free D1 plan has daily usage and storage limits. After publishing, submit /sitemap.xml in Google Search Console and request indexing. Google decides when and whether to show pages in search results.

## Verify locally

```powershell
$env:CDS_ADMIN_TOKEN = "your-owner-token"
npm run smoke:api
```

The smoke check expects a separate server at `http://127.0.0.1:4174` and creates a temporary SQLite database when the server is launched with a separate `CDS_DB_PATH`.

## Sources

- [UPSC CDS I 2027 examination notice](https://www.upsc.gov.in/active-examinations/combined-defence-services-examination-i-2027/)
- [UPSC previous CDS examination papers](https://www.upsc.gov.in/previous-exam-details/?q=Combined+Defence+Services+Examination+%28I%29)
- [Independent CDS English and Mathematics analysis](https://cdsexamanalysis.vercel.app/)
- [Independent CDS General Knowledge topic analysis](https://defencedirecteducation.com/2026/11/17/cds-gk-topic-wise-weightage/)

Fieldnote is made by **harinand.as**. It is an independent preparation companion and is not affiliated with UPSC or the linked coaching providers.

