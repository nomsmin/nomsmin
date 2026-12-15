# Your roadmap: Atishop

Everything between the idea and a live, looked-after website. 4 of 38 launch steps done (11%).

**Next step:** Pick one goal you can count (You).

`[x]` done · `[~]` in progress · `[ ]` to do · `[-]` skipped. Mark a step done or skipped in blueprint.json under `roadmap.steps` (for example `"own.domain": "done"`), then run `blueprint.mjs roadmap` again.

## 1. Decide
_What you're building, for whom, and how you'll know it works._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [x] | **Describe the idea and who it's for**<br>Everything else (pages, data, design) is planned from this one sentence. | You + Nomsmin | 10 min | Free | Must do |
| [ ] | **Pick one goal you can count**<br>"50 bookings a month" tells you after launch whether the site works. Analytics tracks it from day one. | You | 5 min | Free | Must do |
| [ ] | **Reality check: what it really takes, what to cut from version one**<br>Running costs, legal issues and the hardest part, before any code. | You + Nomsmin | 10 min | Free | Must do |
| [x] | **Look through the blueprint and say go**<br>The map, the brand and the build plan, all in blueprint.html. Changing a plan is free; changing code isn't. | You | 20 min | Free | Must do |

## 2. Accounts in your name
_Everything the site runs on belongs to you, not to a developer or a tool._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Buy the domain in your own name**<br>Turn on auto-renew, the registrar lock and 2FA. A lapsed domain takes the site and email down, and someone else can buy it. | You | 15 min | About $10 to $20 a year | Must do |
| [ ] | **Hosting and database accounts in your name**<br>Vercel plus Neon or Supabase by default. If a freelancer owns them, they own your site. | You | 20 min | Free to start, about $20 to $45 a month with real traffic | Must do |
| [ ] | **The code lives in your own GitHub account**<br>With 2FA on. You can hand it to any developer later. | You | 10 min | Free | Must do |
| [ ] | **Email sending account and a business mailbox**<br>Receipts and password resets need a sender (Resend, Postmark) and DNS records so they don't land in spam. | You + Nomsmin | 30 min | Free to about $20 a month | Must do |
| [ ] | **Payment account in the business's name**<br>Stripe, bKash or SSLCommerz. Verification can take days, so start early. Only you can paste the live keys. | You | 1 hour, plus waiting for approval | Per-sale fees only | Must do |

## 3. Words and photos
_The real content. Sites stall here more than anywhere else._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Content list for every page**<br>Nomsmin drafts docs/nomsmin/content-plan.md: each page's text and photos, and who provides them. You fill in what only you know. | You + Nomsmin | 1 to 3 hours | Free | Must do |
| [ ] | **How the site should sound**<br>Three words for the tone (for example: warm, plain, expert) so every page reads like one person wrote it. | You | 10 min | Free | Recommended |
| [ ] | **Photos you own or have a licence for**<br>Your own photos beat stock. Never copy images from other sites: it's a legal risk and looks fake. | You | Varies | Free to a photographer's fee | Must do |
| [ ] | **Have the legal pages reviewed**<br>Nomsmin writes privacy, terms, refund and cookie pages as editable drafts. A lawyer (or a trusted template service) should check them. | You | 1 to 2 hours | Free to a lawyer's fee | Must do |

## 4. Build
_Nomsmin builds one tested phase at a time._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Phase 0: Plan**<br>Planning and setup. | You + Nomsmin | 1 session | Free | Must do |
| [ ] | **Phase 1: Foundation**<br>Planning and setup. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [x] | **Phase 2: Auth and roles**<br>30 of 30 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [x] | **Phase 3: Admin shell**<br>13 of 13 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [~] | **Phase 4: Products and orders**<br>0 of 56 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [ ] | **Phase 5: Payments**<br>0 of 22 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [ ] | **Phase 6: Website content**<br>0 of 5 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [ ] | **Phase 7: Customer side**<br>0 of 10 pieces built. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [ ] | **Phase 8: Launch check**<br>Planning and setup. | Nomsmin | 1 to 3 sessions | Free | Must do |
| [ ] | **Phase 9: Add-ons**<br>Planning and setup. | Nomsmin | 1 to 3 sessions | Free | Must do |

## 5. Check before launch
_Prove it works, is safe, and is fast on a real phone._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Feature tests pass**<br>One test per page and action proves the main flows work after every change. | Nomsmin | Built into each phase | Free | Must do |
| [ ] | **Security check passed and certified**<br>The attack suite, fixes and retests, then a certificate the owner can show. | Nomsmin | 1 session | Free | Must do |
| [ ] | **Fast on a cheap phone**<br>Lighthouse on the key pages against the budgets (page shows in 2.5 s, no jumping layout). | Nomsmin | 30 min | Free | Must do |
| [ ] | **Load test on staging**<br>Many visitors at once (a sale, a post going viral) without slowing down or erroring. | Nomsmin | 15 min | Free | Must do |
| [ ] | **Try it on real phones and browsers**<br>Safari on an iPhone, Chrome on a cheap Android, Firefox, and Safari on a Mac. Emulators miss things. | You | 30 min | Free | Must do |
| [ ] | **No placeholder text or demo data left**<br>"Lorem ipsum", "Your headline here" and sample products on a live site lose trust instantly. | Nomsmin | Automatic | Free | Must do |
| [ ] | **No broken links**<br>Every menu, footer and button link goes somewhere real. | Nomsmin | Automatic | Free | Must do |
| [ ] | **Three people try the main task**<br>Watch them book, buy or sign up without help. Where they hesitate is what to fix. | You | 1 hour | Free (or a coffee each) | Recommended |

## 6. Launch
_Switch it on and make sure people (and Google) can find it._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Analytics on, tracking your goal**<br>Privacy-friendly analytics after cookie consent, with your goal as an event. Without it you can't tell if the site works. | Nomsmin | Built in Phase 7 | Free tier (Plausible, Umami or PostHog) | Must do |
| [ ] | **Spam protection on public forms**<br>A hidden honeypot field plus Cloudflare Turnstile on contact, sign-up and review forms. Rate limits alone don't stop bots. | Nomsmin | Built in | Free | Must do |
| [ ] | **Go-live switches**<br>Live payment keys (you paste them), the domain and HTTPS, search engines allowed, test data removed, backups on. | You + Nomsmin | 1 hour | Free | Must do |
| [ ] | **Tell Google and Bing the site exists**<br>Verify the site in Google Search Console and Bing Webmaster Tools, submit the sitemap, and check how links look when shared. | You | 20 min | Free | Must do |
| [ ] | **Google Business Profile**<br>For a local business (gym, salon, clinic, restaurant): this is how people find you on Maps. Skip if you're online only. | You | 30 min, plus verification | Free | Optional |
| [ ] | **Tell people**<br>Who to tell first, where to post, and a first offer or reason to visit now. | You | 1 hour | Free | Optional |

## 7. After launch
_A site is a garden, not a statue. Small regular care keeps it healthy._

| | Step | Who | Time | Cost | Priority |
| --- | --- | --- | --- | --- | --- |
| [ ] | **Weekly: glance at errors and failed jobs**<br>The Maintenance tab and error alerts. Five minutes catches problems before customers do. | You + Nomsmin | 5 min a week | Free | After launch |
| [ ] | **Monthly: updates and your goal**<br>Apply dependency updates (Renovate or Dependabot opens them), and check the goal in analytics. | You + Nomsmin | 30 min a month | Free | After launch |
| [ ] | **Every 3 months: test a backup, re-run the security check, review staff access**<br>A backup you've never restored isn't a backup. The security certificate lasts 90 days on purpose. Remove staff who left and rotate API keys. | You + Nomsmin | 1 hour | Free | After launch |
| [ ] | **Yearly: domain renewal and legal pages**<br>Check auto-renew is still on and the card on file works, and have the legal pages re-read against any new rules. | You + Nomsmin | 2 hours | Domain renewal | After launch |
| [ ] | **Collect feedback and plan version 2**<br>A simple feedback form, and a "next features" list in the blueprint built from what real users ask for. | You + Nomsmin | Ongoing | Free | After launch |
| [ ] | **Decide how long to keep data**<br>Orders (for tax), logs and deleted accounts each get a time limit, written into the privacy page. | You + Nomsmin | 20 min | Free | Recommended |
| [ ] | **An outage notice you can switch on**<br>A maintenance banner from admin, so customers see "we'll be right back" instead of an error. | Nomsmin | Built in | Free | After launch |

_Times and costs are rough guides for a small site in 2026. Check current prices with each provider._
