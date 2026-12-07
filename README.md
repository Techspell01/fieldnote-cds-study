# Fieldnote — Defence Exam Study Companion

A free, original-question study website for CDS, IB ACIO Grade II, and Indian Navy SSC Officers preparation. It includes a Common Test for shared topics, a Navy SSB preparation guide, a Node.js local server with SQLite, a Cloudflare Workers deployment with durable D1 storage, source-linked Daily GK, topic analysis, and a private owner analytics dashboard.

## Run locally

Requirements: Node.js 24.15 or newer.

```powershell
npm start
```

Open <http://127.0.0.1:4173>. Student accounts, attempts, question exposures, and site analytics are stored in `data/fieldnote.sqlite`. Do not delete this file if you want to keep local student progress.

The CDS bank contains 2,800 original practice questions across 14 topics. The IB ACIO Grade II and Indian Navy SSC preparation banks each contain 3,600 questions across 18 topics: a shared foundation plus four exam-specific topics. Each topic has 200 questions, and a topic session serves up to 40 fresh questions at a time. Question banks and progress are kept separate by selected exam.

The IB mixed practice follows the 2025 Tier-I scheme of 100 questions: 20 each in Current Affairs, General Studies, Numerical Aptitude, Reasoning / Logical Aptitude, and English. The app also links to descriptive Tier-II preparation sources. Confirm the next official notice before the 2027 cycle.

The current Indian Navy SSC Officers notice does not describe a standalone written examination. That workspace contains original OIR-style drills and a dedicated SSB guide with PPDT picture practice, interview prompts, group discussion tips, naval awareness, and selection-stage notes. It does not present practice as Navy SSC previous-paper questions or an official written score. Entry-specific notices and call-up instructions take precedence.

## Student features

- Sign-up and sign-in, with password hashes and HTTP-only sessions
- Exam selector for CDS, IB ACIO Grade II, and Indian Navy SSC Officers, with separate dashboards and saved progress
- IMA, INA, AFA, and OTA targets; Mathematics is hidden for OTA
- Timed mixed and topic practice; CDS Daily GK sessions
- A 40-question Common Test and topic drills across the 14 topics shared by all three question banks; attempts are saved to the selected exam's progress and have no negative marking
- Navy SSB preparation with original PPDT practice scenes and timers, stage guidance, interview practice prompts, and group discussion motions
- Exam-specific scoring: CDS uses −1/3, IB ACIO Tier-I uses −1/4, and Navy SSB drills have no official written-paper score
- Answer explanations, original comprehension passages, progress history, and topic-level study recommendations
- Exam-specific 2027 preparation outlooks that describe important syllabus areas, not exact predicted questions
- Links to UPSC papers and keys, IB memory-based compilations, and current Indian Navy SSC selection notices
- Responsive black-and-white design

## Question content and updates

The built-in practice banks are original Fieldnote material. They are not copied from UPSC, IB, or coaching-company question text. CDS papers and keys are linked from UPSC. IB memory-based papers are candidate-recall references rather than official IB releases. The Navy SSC section links to official notices and SSB information because the current entry has no standalone written-paper archive.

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

Open `/admin` and enter the private `CDS_ADMIN_TOKEN` value configured in `.env`. The dashboard remembers this browser for up to one year with an HttpOnly cookie, so the token is not kept in browser storage or sent again by the page. The dashboard shows unique browsers, page views, student accounts, completed sessions, and active question count. It also accepts reviewed Daily GK batches. Analytics uses a first-party random cookie and stores a salted hash, date, route, and view count; it does not store visitor IP addresses or use an advertising analytics service. Cookie deletion or another browser may count the same person as another visitor.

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
- [Ministry of Home Affairs vacancies and notices](https://www.mha.gov.in/notifications/vacancies)
- [MHA official ACIO-II/Exe 2025 recruitment links](https://www.mha.gov.in/sites/default/files/A2Exe_linkpage_18072025.pdf)
- [IB ACIO Grade II/Executive 2025 detailed advertisement](https://g03.tcsion.com/per/g03/pub/726/EForms/image/ImageDocUpload/71161/1/2101671558.pdf)
- [IB ACIO 2021 memory-based paper · Adda247](https://wpassets.adda247.com/wp-content/uploads/multisite/sites/2/2021/02/18181614/Formatted-IB-ACIO-Grade-II-Memory-Based-Paper-Based-on-Papers-of-18th-Feb-2021-.pdf)
- [IB ACIO 2024 memory-based questions · Jagran Josh](https://www.jagranjosh.com/articles/ib-acio-memory-based-questions-2024-asked-in-officer-grade-2-executive-exam-1705494875-1)
- [Indian Navy SSC Officers advertisement · June 2026](https://www.joinindiannavy.gov.in/files/Advertisement_SSC_Jun_2026.pdf)
- [Indian Navy recruitment portal](https://www.joinindiannavy.gov.in/)

Fieldnote is made by **harinand.as**. It is an independent preparation companion and is not affiliated with UPSC or the linked coaching providers.
