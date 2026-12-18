# Owned and partnership marketing for small dev/design digital products (research date 2026-12-19)

> Scope: email list building, launch and countdown sequences, free newsletter coverage, affiliates, partnerships and bundles, seasonal promotions, checkout recovery and referrals. Product Hunt day-of-week data and newsletter sponsorship prices are already in `research_notes/元件庫競品與商業決策研究/launch_channels.md` (React Status about 53k subscribers, Frontend Focus about 69k, JavaScript Weekly about 163k, Bytes 210k+, TLDR Dev about 470k, plus paid slot prices) and are not repeated here.
> Labels: [Evidence] = number from a named source; [Vendor] = claim by a company selling the tool or service; [Anecdote] = a single maker's report; [Estimate] = my inference, not sourced.
> SunUI facts used (from the assignment): Founding US$79 lifetime until 2027-01-20 23:59 Taipei; Pro US$129; Team US$349; PH Saturday 2027-01-16; Show HN 2027-01-18; almost no email list; about 18 visits/day; 0 paid; SHOPLINE (TWD) live, Polar (USD) not yet live. About 32 days remain until the Founding close.

## 1. Building an email list fast from free products (lead magnets, opt-in rates, tools)

### Takeaway
Opt-in rates for a specific, useful freebie are usually quoted at 5 to 20% of landing-page visitors (higher for warm traffic), but at about 18 visits/day even a strong 10% rate gives roughly 50 subscribers before the Founding close, so the list will be small; the lever is the PH and HN spikes, not the daily baseline. Free tiers are enough: Kit is free to 10,000 subscribers, Resend sends 3,000 emails a month free, Buttondown is free only to 100.

### Cited Findings
**Opt-in benchmarks**
- [Evidence] Unbounce 2024 Conversion Benchmark Report: 41,000 landing pages, 464 million visitors, 57 million conversions; median landing page converts at 6.6%. [Unbounce methodology](https://unbounce.com/conversion-benchmark-report/methodology/); [MarketingProfs summary](https://marketingprofs.com/charts/2024/52374/landing-page-conversion-benchmarks)
- [Evidence, secondary] Email traffic converts at 19.3% on landing pages vs 11.3% for paid search (Unbounce Q4 2024, as cited). [Leadpages benchmarks](https://www.leadpages.com/blog/landing-page-conversion-benchmarks-2026)
- [Evidence, secondary] Lead magnet opt-in typical range 5 to 20%; cold traffic about 3 to 10%; warm traffic 15 to 30% with a strong offer. A MailerLite study of 41,000 forms (as cited) reported 22.16% average form conversion, learning content 27.4%, generic newsletter asks 17.46%. [digitalapplied](https://www.digitalapplied.com/blog/lead-magnet-conversion-benchmarks-2026-b2b-data-guide/); [shno.co](https://www.shno.co/marketing-statistics/lead-magnet-conversion-statistics). These are secondary compilations; primary data not checked.
- [Evidence, secondary] Gated eBooks fell below 0.9% conversion in 2024, while interactive tools and templates reached 5.2% or higher (HubSpot-based figure, as cited). [amraandelma](https://www.amraandelma.com/lead-magnet-conversion-statistics/). Cheat-sheet pages at about 34% and coupon pages up to 82% are claimed by [mycodelesswebsite](https://mycodelesswebsite.com/lead-magnet-statistics/) with no traceable primary source; treat as unreliable.
- [Anecdote] Pre-launch lists: one founder reported 53% open and 5% click on a pre-launch list; another 46% open on a 68-person list. Neither reported sales. [Indie Hackers: 1,000 subscribers before launch](https://www.indiehackers.com/post/how-we-got-1-000-email-subscribers-before-launch-with-a-simple-landing-page-9e731a802a); [Indie Hackers: Alta Bits](https://www.indiehackers.com/product/alta-bits/-LzLjYTJzdKoTnXxDYWX)
- [Anecdote] A PH launch drew about 1.5K visitors and converted about 30% of them to subscribers (1,170 new subscribers): a free newsletter offer, not a sale. [Blogging for Devs](https://bloggingfordevs.com/product-hunt-launch)
- [Evidence, prior note] Dub.co entered its PH day with a 25,000+ email list and got 663 signups (about 8 times a normal day). [Dub blog](https://dub.co/blog/product-hunt)

**Tools and free tiers**
- [Evidence] Kit (ConvertKit) Free plan: up to 10,000 subscribers, unlimited forms, landing pages and broadcasts; automations/sequences stop if you go over the limit. Older third-party pages still say 1,000. [Kit help](https://help.kit.com/en/articles/16627071); [Kit plans](https://kit.com/plans); [Sender review](https://www.sender.net/reviews/kit/pricing/free-plan)
- [Evidence] Buttondown: free for the first 100 subscribers (cut from 1,000 in 2022). [Buttondown pricing](https://buttondown.com/pricing); [Buttondown repricing post](https://buttondown.com/blog/repricing)
- [Evidence] Resend: free plan 3,000 transactional emails a month, 100 per day; paid from US$20/month for 50,000. [Resend new free tier](https://resend.com/blog/new-free-tier); [Resend pricing](https://resend.com/pricing.md). A 2025 review says the free marketing (broadcast) plan allows 1,000 contacts with unlimited sends; not confirmed on the pricing page. [UserJot](https://userjot.com/blog/resend-pricing-in-2025)

### Inferences
- [Estimate] 18 visits/day x 32 days = about 580 visits; at 5 to 10% opt-in that is about 30 to 60 subscribers before 2027-01-20 from baseline traffic. The PH and HN days are where a list is actually captured, so an opt-in must be live and visible on the home page and every block page before 2027-01-16.
- SunUI's free catalog is not gated, which is right for reach, but leaves nothing to trade for an email. Candidate lead magnets that do not break the free-catalog freeze: "launch-day reminder plus Founding deadline reminder" (one-click, the cheapest ask), a downloadable "motion timing cheat sheet" built from `lib/motion.ts` and DESIGN.md values, or early access to the PH-day Pro scene preview. Templates and tools out-convert eBooks in the cited data, so a practical artefact beats a PDF essay.
- Tool choice: Kit free (10,000 cap, forms, broadcasts) is the simplest; Resend is already a developer tool and fine for transactional and small broadcasts, but its free tier caps at 100 emails/day, which a launch blast to more than 100 people would hit. Buttondown free (100) is too small.

### Gaps
- No primary benchmark for developer-specific lead magnets (component packs, Figma files) was found; all opt-in ranges are cross-industry secondary compilations.
- No data on whether Kit free plan includes sequences for under-limit accounts beyond the help-page wording; check before relying on automated countdowns.

## 2. Launch and countdown email sequences for a founding/early-bird deadline

### Takeaway
The best-documented pattern is that sales bunch at the close: practitioner reports put 40 to 60% of a scarcity launch's sales on the last day, and senders who mail 4 times in the final 48 hours outsell those who mail about twice. This is a multiplier on a list; with no list it multiplies nothing.

### Cited Findings
- [Anecdote/practitioner, 2016] Across affiliate launches, "40-60% of launch sales can come on the last day"; some top affiliates got 70%+ in the final 24 hours. Top 5 closers sent 4.1 emails in the last 48 hours vs 1.8 for the others (sample: 37 affiliates, 341 emails). [Matt McWilliams](https://www.mattmcwilliams.com/how-close-sales-final-day-launch/)
- [Anecdote, single test] Cart-close-day test: 2 emails (7am, 7pm) US$4,790; 3 emails US$6,209; 4 emails (7am, 1pm, 7pm, midnight) US$9,437; no measurable rise in unsubscribes. [Matt McWilliams](https://www.mattmcwilliams.com/how-close-sales-final-day-launch/)
- [Vendor] Kajabi: in its own scarcity launches "roughly half" of sales came on the last day. [Kajabi](https://www.kajabi.com/blog/how-to-2x-your-next-product-launch)
- [Anecdote] One creator's five-email launch: last three emails produced 74.8% of attributed revenue; about 40% of sales in 48 hours. [Goodreads author blog, launch debrief pt. 2](https://www.goodreads.com/author_blog_posts/23025116-launch-debrief-pt-2-sales-breakdown-unsubscribes-refund-rates-and)
- [Anecdote] A maker made US$7K in 5 days with a lifetime deal, a countdown timer and email updates. [Indie Hackers](https://www.indiehackers.com/post/dc6ec17c84)
- [Opinion] Fake countdowns that reset on each visit can lose the buyer for good. [Convertcart](https://www.convertcart.com/blog/abandoned-cart-email-subject-lines)
- [Opinion] A list left dormant is a re-engagement problem, not a launch asset; one suggestion is to email the list about a week after PH using the PH page as the reason. [Indie Hackers](https://www.indiehackers.com/post/we-launched-on-product-hunt-and-deliberately-didnt-email-our-list-here-s-what-happened-e1bf4b93c9)

### Inferences
- [Estimate] Suggested sequence for SunUI (all times Taipei, deadline real and fixed): welcome on signup (what Founding is, the date); 2027-01-15 "tomorrow on PH" (ask to visit, no hard sell); 2027-01-16 PH live; 2027-01-18 Show HN plus "2 days left"; 2027-01-19 "24 hours left"; 2027-01-20 four emails roughly 09:00, 14:00, 20:00 and 23:00 (last call, one hour before 23:59). Followers in US time zones see the 23:59 Taipei deadline as the morning of 2027-01-20 in US Eastern, so state the deadline in UTC and US time too.
- The countdown on site must be the real deadline (2027-01-20 23:59 Taipei), never per-visitor, to match the cited warning and SunUI's earlier decision not to move deadlines.
- Because PH (01-16) and the close (01-20) are four days apart, PH and HN visitors who subscribe get the whole close sequence; this is the main reason to have the opt-in live before PH.

### Gaps
- No developer-tool or UI-kit specific data on last-day share was found; the cited numbers come from info-product and course launches, whose buyers may behave differently.

## 3. Free editorial coverage in developer newsletters and roundups

### Takeaway
Free inclusion is possible but the routes are informal: Tailwind Weekly has a public submission form; Cooperpress (JavaScript Weekly, React Status, Frontend Focus) publishes no submission page that I could find, and makers report getting in by contacting editors directly or by being picked up after a strong HN/Reddit/GitHub moment. Coverage in these newsletters drives visible traffic spikes per the anecdotes.

### Cited Findings
- [Evidence] Tailwind Weekly takes submissions (tutorial, website, tweet or resource) through a Google Form; the editor (Vivian Guillen) also invites links via Twitter @vivgui. Older issues pointed to tailwindweekly.com/submit. One directory lists the newsletter as inactive, so check recent issues first. [Submission form](https://docs.google.com/forms/d/e/1FAIpQLSe4ebD1JdmEWXDSDItAAR_hLcQRaaYWbHCw2L0Y3JmZiln1OA/viewform); [Tailwind Weekly issue 16](https://tailwind-weekly.beehiiv.com/p/tailwind-weekly-16-tailwind-ui-is-hiring-we-have-a-twitter-now); [inboxreads](https://inboxreads.co/n/tailwind-weekly)
- [Evidence] JavaScript Weekly and Frontend Focus home pages show no submission instructions or editor contact (815 and 771 issues respectively); both are published by Cooperpress, which describes them as "hand-picked". [javascriptweekly.com](https://javascriptweekly.com/); [frontendfoc.us](https://frontendfoc.us/); [Cooperpress llms.txt](https://golangweekly.com/llms.txt)
- [Anecdote] A React newsletter author reports that JavaScript Weekly (about 300k then, Friday) and React Status (about 55k, Wednesday) each produced visible traffic peaks, that Frontend Focus and smaller newsletters kept sending traffic afterwards, and that they kept reaching out to newsletter authors they knew, which led to more inclusions. [Indie Hackers: #1 on Product Hunt thanks to newsletters](https://www.indiehackers.com/post/1-on-product-hunt-thanks-to-newsletters-and-good-timing-2c7d8809d9) (page returned 403 to the fetcher; figures from search snippet)
- [Anecdote] An open-source JS project submitted to "a couple of JavaScript newsletters" gained 800 GitHub stars in two days. [DEV](https://dev.to/quanticdev/my-project-got-800-stars-in-two-days-on-github-47in)
- [Anecdote] A Tailwind CSS contributor was featured in Cooperpress's Node Weekly. [DEV](https://dev.to/msaaddev/i-got-featured-for-my-work-with-tailwind-css-3hhm)
- [Evidence] Bytes (Fireship) publishes Monday and Thursday; the only visible commercial route is bytes.dev/advertise; no free submission route found. [bytes.dev](https://bytes.dev); [inboxreads Bytes](https://inboxreads.co/n/bytes)
- [Evidence] TLDR: no public free submission route found in this search. [draft.dev newsletter list](https://draft.dev/learn/the-ultimate-list-of-developer-newsletters)

### Inferences
- Newsletters cover things that are already moving. The practical path: get a free, useful, linkable artefact (a block page, a port guide, or a "how this motion is built" article) onto HN/Reddit/X around 2027-01-16 to 01-18, then send short, link-first notes to editors the same week. Cooperpress issues ship weekly, so a pickup may land after the 01-20 close; plan the post-close message (Pro US$129) for that traffic.
- Submit to Tailwind Weekly now (form is free); submit a technical write-up rather than a sales page, since editorial picks favour tutorials and resources.

### Gaps
- No official free-submission policy found for Cooperpress newsletters, Bytes, TLDR, Smashing or CSS-Tricks; editor contact must be found manually on each site or social profile.
- No success rate data for cold submissions.

## 4. Affiliate programs for UI kits

### Takeaway
30% is the de facto rate across UI kit sellers (shadcnblocks, Untitled UI, Magic UI Pro, shadcn Studio, Tailkits), usually with a 30-day cookie, run on Lemon Squeezy's built-in affiliates or on Tolt/Affonso. No seller publishes how much revenue affiliates produce.

### Cited Findings
- [Evidence] shadcnblocks: 30% commission, 30-day tracking, Lemon Squeezy tracking script on the whole site. [shadcnblocks affiliates](https://shadcnblocks.com/affiliates) (from search summary; direct fetch returned 429)
- [Evidence] Untitled UI: 30% per sale, up to US$299.70 per sale, signup through Lemon Squeezy. [Untitled UI affiliates](https://untitledui.com/affiliates)
- [Evidence] Magic UI Pro: 30% per sale, up to US$149.70 (based on a US$499 team licence), example average order US$129, run on Tolt (magicui.tolt.io). [Magic UI Pro affiliates](https://pro.magicui.design/affiliates)
- [Evidence] shadcn Studio: 30%, 30-day cookie, monthly PayPal payouts. [shadcn Studio ambassador terms](https://shadcnstudio.com/ambassador-terms-and-condition)
- [Evidence] Tailkits UI: 30%, free to join, instant approval. [Tailkits affiliates](https://tailkits.com/ui/affiliates/); shadcncraft runs its program on Affonso. [Affonso](https://affonso.io/affiliate-programs/shadcncraft-affiliate-program)
- [Evidence] Gumroad's own marketplace affiliate takes a fixed 10%; creator-set rates are separate. [Gumroad help](https://gumroad.com/help/article/333-affiliates-on-gumroad)
- [Evidence] Polar has no native affiliate program; Affonso, Referly and Sled integrate with Polar (Referly checks discount codes first for attribution). Polar discount codes are 3 to 256 alphanumeric characters, case-insensitive, also applicable via API or preset on checkout links. [Polar Affonso docs](https://polar.sh/docs/features/integrations/affonso); [Referly Polar](https://www.referly.so/docs/help-center/integrations/polar); [Sled](https://fazier.com/launches/sled); [Polar discounts](https://polar.sh/docs/features/discounts.md)
- [Evidence] Tool costs: Rewardful from US$49/month, states 0% transaction fee [Rewardful pricing](https://www.rewardful.com/pricing-old), [Rewardful article](https://www.rewardful.com/articles/affiliate-software-transaction-fees); a competitor claims a 9% payout fee (unverified) [competitor page](https://affiliate-manager-mu.vercel.app/es/blog/rewardful-alternative-no-commission-fees). Dub Partners from US$75/month per Dub's own comparison [Dub vs Rewardful](https://dub.co/compare/rewardful); Referly (a competitor) says US$90/month plus 5% payout fee [Referly](https://www.referly.so/pricing/dub-pricing). Conflict unresolved.

### Inferences
- With 0 sales and no audience, an affiliate program mostly matters for creators who already review UI kits (YouTube, X, newsletters). A coupon-code-based setup (unique Polar code per creator, tracked manually, 30% paid by hand) costs nothing and avoids a US$49 to 90/month tool, which would conflict with the user's free-tier rule until revenue exists. [Estimate]
- SHOPLINE affiliate support was not researched; check it before choosing a code scheme that must work on both checkouts.

### Gaps
- No public data on what share of sales UI kit sellers get from affiliates.

## 5. Partnerships: bundles, boilerplate inclusion, marketplace cross-listing

### Takeaway
I found no documented case of a UI block library being bundled into ShipFast, Makerkit or supastarter; those kits ship shadcn/ui themselves, and ShipFast offers buyers a pack of partner discounts. Bundle evidence exists only from indie games, where bundles can be large but may hurt full-price sales.

### Cited Findings
- [Evidence, third-party review] ShipFast purchase includes a Discord community and "a bundle of partner discounts" (partners not named). [Dupple review](https://dupple.com/reviews/shipfast)
- [Vendor] Makerkit ships "every Shadcn UI component pre-installed and themed" on Tailwind v4. [Makerkit](https://makerkit.dev/)
- [Evidence, listing] supastarter one-time pricing US$299 Solo to US$1,499 Agency. [Makerkit vs supastarter](https://makerkit.dev/makerkit-vs-supastarter) (competitor page)
- [Evidence, historical, games] A small 2011 "5 For 5" indie bundle sold 3,642 bundles for about US$18,094. [Game Developer postmortem](https://gamedeveloper.com/business/the-5-for-5-indie-game-bundle-postmortem). Bundles were 39% of one game's revenue. [Game Developer](https://www.gamedeveloper.com/business/ethan-meteor-hunter-the-bomb-of-an-indie-platformer-that-sold-100-000-units). One developer saw Steam sales flatline after a bundle; another saw no drop. [Game Developer: think before you bundle](https://gamedeveloper.com/business/think-before-you-bundle); [Game Developer: Humble Bundle post-mortem](https://gamedeveloper.com/business/humble-bundle-insta-post-mortem)
- [Evidence] Indie Hackers runs community Black Friday deal threads where makers list their own offers (example: a UI kit at US$44.50, down from US$89, 2021). [Indie Hackers deal list](https://www.indiehackers.com/post/black-friday-deals-from-indie-hackers-add-your-own-deal-in-the-comments-1db6dd2f55)

### Inferences
- The realistic partnership for SunUI before 2027-01-20 is a perk swap: offer ShipFast/Makerkit/supastarter (or smaller boilerplates on starterindex.com) a buyer-only SunUI code, in exchange for a listing in their partner-discount page. It costs only a coupon. [Estimate]
- Bundling a lifetime Founding licence into someone else's bundle risks anchoring SunUI at a lower price right before launch; the game-bundle evidence is mixed. [Estimate]

### Gaps
- No public results from UI-kit or dev-tool bundles in 2024 to 2026; no data on boilerplate partner-perk conversion.

## 6. Seasonal promotions and launch discounts

### Takeaway
UI kit sellers routinely run Black Friday to Cyber Monday sales of up to 60 to 80% off and start a few days early, but no seller publishes Black Friday's share of annual revenue. No Lunar New Year data for dev products was found. Black Friday 2026 has passed, so this matters only for planning 2027.

### Cited Findings
- [Evidence] Tailkits: many UI kit and template sellers start sales a few days before Black Friday and run through Cyber Monday; its 2025 roundup listed deals up to 60% off. [Tailkits BF 2025](https://tailkits.com/blog/black-friday-ui-deals-2025/); [Tailkits BF](https://tailkits.com/blog/black-friday-ui-deals/)
- [Evidence] Peerlist 2025 list: a SaaS boilerplate at 40% off, valid 2025-11-18 to 12-02. [Peerlist](https://peerlist.io/vinishbhaskar/articles/best-black-friday-deals-for-developers-and-desginer)
- [Evidence] Developer deal roundups cite up to 80% off. [UIdeck 2026](https://uideck.com/blog/black-friday-deals-for-developer); [DEV 80% off UI kits](https://dev.to/fredy/black-friday-80-premium-ui-kits-and-templates-for-figma-react-and-bootstrap-58j)
- [Evidence] Lemon Squeezy publishes yearly Black Friday deal lists for its sellers (free exposure). [Lemon Squeezy BF 2024](https://www.lemonsqueezy.com/blog/black-friday-deals-2024); starterindex keeps a boilerplate BF/CM deals page. [starterindex](https://starterindex.com/boilerplate/black-friday-cyber-monday-deals)
- [Evidence, lifetime only] Frameblox (Framer UI kit) shows US$136,537 all-time revenue on TrustMRR; no seasonal split. [TrustMRR](https://trustmrr.com/startup/frameblox)

### Inferences
- Lunar New Year 2027 falls in early February (after the Founding close). A Lunar New Year promotion would undercut the "Founding is the lowest price" promise made to January buyers; if used at all, make it a non-price item (bonus scene, Taiwan-market SHOPLINE campaign) rather than a discount. [Estimate]
- For 2027 Black Friday, the cited norm (start a few days early, run through Cyber Monday, list on deal roundups) is the free part worth copying.

### Gaps
- No source gives Black Friday or any seasonal sale's share of annual revenue for a UI kit or dev template seller.
- No Lunar New Year promotion data for software or digital products.

## 7. Abandoned checkout recovery and post-purchase referral loops

### Takeaway
Merchant-of-record platforms increasingly do checkout recovery for you (Lemon Squeezy sends up to 3 reminders over 3 days for a 5% fee on recovered revenue; Paddle offers recovery with a one-time discount), but I found no native recovery feature in Polar. Generic data says a reminder within an hour converts best.

### Cited Findings
- [Evidence] Lemon Squeezy abandoned cart emails: automatic, opt-out in Settings > Recovery, 5% fee on recovered revenue, not sent for stores under a week old; up to 3 reminders over 3 days after the email is entered at checkout. [Lemon Squeezy docs](https://docs.lemonsqueezy.com/help/online-store/abandoned-cart-emails); [Lemon Squeezy announcement](https://www.lemonsqueezy.com/new-abandoned-cart-emails/)
- [Evidence] Paddle checkout recovery can attach a one-time percentage discount to win back abandoned transactions. [Paddle docs](https://developer.paddle.com/build/checkout/checkout-recovery); Creem also documents a recovery add-on. [Creem](https://docs.creem.io/features/addons/abandoned-cart-recovery)
- [Evidence, secondary] Rejoiner (cited by Shopify): a follow-up one hour after abandonment averaged 16% conversion; Klaviyo data (cited by Shopify) shows 6% average click rate on cart recovery emails. [Shopify](https://www.shopify.com/blog/abandoned-cart-emails)
- [Opinion] Common timing: about 1 hour, 1 day, then a last call 3 to 5 days later; keep any discount for the last email so buyers do not learn to abandon. [ActiveCampaign](https://www.activecampaign.com/blog/abandoned-cart-series)
- [Evidence] No Polar-native abandoned checkout recovery found in docs or search results. [Polar changelog](https://polar.sh/docs/changelog/recent)

### Inferences
- For Polar, recovery would need SunUI's own code: listen for checkout created/updated webhooks with an email and no completed order, then send one reminder via Resend about an hour later and one on the last Founding day. Under the Founding deadline the natural recovery hook is the deadline itself, not a discount. [Estimate; verify Polar webhook events before building]
- Referral loop: the cheapest version is a per-buyer coupon (Polar discount code) shown on the thank-you page and in the receipt ("give a friend 10%, get X"), tracked by code. No UI-kit referral results were found, so treat this as untested. [Estimate]

### Gaps
- SHOPLINE's abandoned checkout and referral features were not researched.
- No published referral-program results for UI kits or component libraries.
