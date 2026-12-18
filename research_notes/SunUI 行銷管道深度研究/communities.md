# Developer communities for a solo UI-library maker: Reddit, Hacker News, Dev.to/Hashnode, GitHub awesome lists, Discord

Research date: 2026-12-19. Scope: go beyond `元件庫競品與商業決策研究/launch_channels.md` and `first_customers_cases.md` (those already cover PH stats, newsletter prices, Aceternity $8k week, Zukoni first sale from a Tailwind subreddit, Indie Kit via Reddit). Method notes: reddit.com JSON and rules pages could not be fetched in this session (the automated request was blocked), so subreddit rules below come from third-party mirrors and guides and are marked unverified. HN numbers come straight from the HN Algolia API and are reliable. No em dashes.

## Q1. Subreddit self-promotion rules and examples of UI-library posts that worked

### Takeaway
The big general subs (r/webdev, r/reactjs, r/programming) confine project posts to a weekly day or thread and are hostile to anything that reads as an ad; the smaller, niche subs (r/SideProject, r/tailwindcss, r/nextjs) are where documented first sales for Tailwind libraries came from. No verified upvote or traffic figures for a specific UI-library Reddit post were found.

### Cited Findings
- r/webdev: project, portfolio and feedback posts only on Showoff Saturday; posts on other days are removed; commercial promotion or solicitation banned; points users to Reddit's 9:1 guideline (from an unofficial mirror of the sidebar, unverified) — [r-weld mirror](https://r-weld.vercel.app/r/webdev); [redship summary](https://redship.io/best-subreddits/developers)
- r/webdev enforcement: a user's free front-end site was removed from Showoff Saturday because the post read like an advertisement (Q&A aggregator, second-hand) — [yomotherboard](https://yomotherboard.com/question/why-was-my-free-front-end-website-removed-from-showoff-saturday/)
- r/reactjs: "Portfolio Showoff Sunday" flair created by mod vote in January 2021, portfolios Sunday only (rule 7 at the time); the flair still appears in recent listings — [r/reactjs mod post via redlib mirror](https://redlib.hackliberty.org/r/reactjs/comments/kzmt3u/introducing_portfolio_showoff_sunday_user_flair)
- A 2026 dev-tool marketing guide says r/reactjs (680K) allows self-promotion only in a Friday "Promote Your Project" thread, r/webdev (1.5M) only in the Showoff Saturday megathread, r/programming (6.2M) Saturdays only, r/javascript (2.8M) allows open-source or free projects and paid tools need mod approval, r/SideProject (280K) is "the most supportive" (third-party guide, no publish date, member counts unverified; the Friday thread claim conflicts with the Sunday flair above, check the live sidebar) — [teract.ai](https://www.teract.ai/resources/reddit-marketing-developer-tools-2026)
- Same guide's generic rules: about 9 helpful comments per promotional post, at most 1 promo post per subreddit per month, 30 days between posts about the same tool unless a major update, 500+ comment karma before promoting (guideline, not subreddit rules) — [teract.ai](https://www.teract.ai/resources/reddit-marketing-developer-tools-2026)
- Same guide claims an unnamed "React component library (free + Pro)" posted to r/reactjs, r/webdev, r/javascript got 1.2K upvotes, 18K visits, 3.8K npm downloads and $4.2K MRR; the product is not named and cannot be verified, treat as illustrative only — [teract.ai](https://www.teract.ai/resources/reddit-marketing-developer-tools-2026)
- Recommended title formula from that guide: "I built [Tool] to solve [specific problem]. Looking for feedback", body = problem, what you built, how it works and stack, a specific ask; include a demo GIF or video and GitHub link — [teract.ai](https://www.teract.ai/resources/reddit-marketing-developer-tools-2026)
- Already in earlier notes (not repeated): Zukoni UI's first sale came from asking a Tailwind subreddit for opinions; Indie Kit reached $6K mostly via Reddit — see `first_customers_cases.md` Q1.
- r/nextjs, r/tailwindcss, r/Frontend, r/web_design, r/shadcn, r/UI_Design rules: not obtained (see Gaps).

### Inferences
- For SunUI the safe sequence is: r/SideProject and r/tailwindcss or r/nextjs first (niche, feedback framing, free blocks as the subject), r/webdev only on a Saturday, r/reactjs only in its designated thread or flair. Lead with a free MIT block (the liquid-glass nav), not the Pro price.
- "Asking for opinions" framing is the format with a documented first sale (Zukoni); "launch" framing is what r/webdev removes.

### Gaps
- Live rule text for every listed subreddit: reddit.com could not be fetched in this session; the user should open each `/r/<name>/about/rules` before posting. Whether r/shadcn exists and its size: unverified.
- Verified upvote counts and traffic for named UI-library Reddit posts (Magic UI, Aceternity, React Bits): none found in searches.

## Q2. Post formats and titles that work

### Takeaway
On HN, the UI-library posts that scored highest had either a playful or very specific hook ("a react component library of design tropes", "reverse engineered top websites") or a narrow technical claim ("CSS generator for a high-def glass effect"), and a short honest first line about why the author built it. Generic "X – Tailwind Components Library" titles score in the low hundreds at best.

### Cited Findings
- Top Show HN UI-library titles since 2023 (points / comments): "Performative-UI – A react component library of design tropes" 1,181 / 213 (2026-06) — [HN](https://news.ycombinator.com/item?id=48445554); "Gov.uk Vue, a Vue Component Library for the Gov.uk Design System" 223 / 58 — [HN](https://news.ycombinator.com/item?id=41425150); "Flyon UI – Tailwind Components Library" 176 / 82 — [HN](https://news.ycombinator.com/item?id=41727621); "I reverse engineered top websites to build an animated UI library" 156 / 102 (2025-04) — [HN](https://news.ycombinator.com/item?id=43785464); "Open Source TailwindCSS UI Components" 148 / 85 — [HN](https://news.ycombinator.com/item?id=40063014); "Basecoat – shadcn/UI components, no React required" 146 / 77 — [HN](https://news.ycombinator.com/item?id=43971688); "shadcn/UI theme editor" 136 / 41 — [HN](https://news.ycombinator.com/item?id=45706487); "React95" 122 / 42 — [HN](https://news.ycombinator.com/item?id=36661070); "Free animated icon library for Vue" 63 / 18 (2026-06) — [HN](https://news.ycombinator.com/item?id=48395648); "ElevenLabs UI shadcn/UI components for audio" 50 / 3 — [HN](https://news.ycombinator.com/item?id=45496971). All counts from the [HN Algolia API](https://hn.algolia.com/api/v1/search?query=component%20library&tags=show_hn)
- Technical glass write-up: "Show HN: CSS generator for a high-def glass effect" (glass3d.dev, 2025-07) 420 points, 117 comments; pure CSS (backdrop-filter blur/brightness/saturate, texture, box-shadow bevel), the author framed it as an accent effect because it is resource-heavy — [HN](https://news.ycombinator.com/item?id=44445238)
- Its comments: missing refraction and edge distortion versus Apple Liquid Glass; SVG feDisplacementMap alternatives praised; sluggish scrolling on mobile, especially Firefox Android; contrast concerns for text on glass — [HN thread](https://news.ycombinator.com/item?id=44445238)
- ReverseUI opened with a personal story (design engineers at sites like Clerk "might be some kind of wizards") rather than a feature list — [HN](https://news.ycombinator.com/item?id=43785464)
- React Bits' Dev.to launch post (2025-01-08) used a first-person "how a small project caught wind" story, screenshots of a 3D demo and prop table, and reported nearly 1,000 GitHub stars in just over a week — [DEV](https://dev.to/davidhaz/introducing-react-bits-a-library-of-beautifully-animated-react-ui-components-kcm)

### Inferences
- SunUI's liquid-glass navigation is the best HN hook: a "how I built a liquid glass nav in CSS/SVG that stays smooth on mobile" write-up directly answers the top complaints in the glass3d thread (refraction, Firefox Android jank, contrast). That is a stronger Show HN or HN link post than "75 animated blocks".
- Titles should name one concrete, slightly surprising thing; avoid adjectives like "beautiful" or "stunning".

### Gaps
- Reddit titles and first lines of top UI-library posts with scores: not retrievable this session.

## Q3. Show HN for UI kits: results, comments, what HN dislikes

### Takeaway
UI-kit Show HNs typically land 100 to 250 points. Comment threads consistently attack: paid code built on others' designs, hidden or login-gated code, heavy GPU use and excessive motion, contrast/accessibility, Safari bugs, licence ambiguity, and suspected vote rings from low-karma accounts. No Show HN for a UI kit disclosed traffic or sales.

### Cited Findings
- ReverseUI (paid $50 animated library, 156 points, 102 comments): commenters objected to charging for components modelled on other sites; the author replied code was written from scratch and inspirations credited; complaints about heavy GPU use in Firefox, excessive motion and reduced-motion support, screen readers, Safari misalignment, an old iPad crash; a buyer said they paid $50 but did not get modifiable raw code; "Login to access the code" called a dark pattern; one user wanted per-component pricing; no traffic or sales disclosed — [HN item via Algolia](https://hn.algolia.com/api/v1/items/43785464)
- Flyon UI (176 points, 82 comments, free, built on Preline): praise for polish; dark-theme purple fails WCAG contrast; data-attribute JSON config hard to maintain; dual MIT plus "Fair Use" licence questioned; one commenter flagged "large amount of praise from low karma accounts"; 8 months of work stated — [HN item via Algolia](https://hn.algolia.com/api/v1/items/41727621)
- Earlier note: a Rails UI Show HN commenter said they close the tab when paid status is hidden — see `first_customers_cases.md` ([hn.svelte.dev](https://hn.svelte.dev/item/46709543))
- Earlier note: Open SaaS by Wasp got 3x more repo visitors from HN than from PH — see `launch_channels.md` ([BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026))

### Inferences
- For the 2027-01-18 Show HN: lead with the free MIT blocks and the shadcn registry install line; state the Pro price plainly in the first comment (hiding it is punished); never gate free code behind login; ship `prefers-reduced-motion` and say so; test Firefox Android and Safari before posting; ask supporters not to upvote en masse (low-karma praise is called out and can get the post flagged).
- Write the first comment by hand in plain language; HN readers flag marketing tone.

### Gaps
- Show HN traffic or sales numbers for any UI kit: none published in the threads examined.

## Q4. Dev.to / Hashnode / Medium tutorials as acquisition

### Takeaway
No source with real traffic or signup numbers from Dev.to, Hashnode or Medium tutorials for a UI library was found. The visible evidence is qualitative: React Bits and ScrollX UI used Dev.to launch posts, but growth was measured in GitHub stars, not Dev.to referrals.

### Cited Findings
- React Bits Dev.to post reports ~1,000 stars in a week but does not show views or attribute stars to Dev.to — [DEV](https://dev.to/davidhaz/introducing-react-bits-a-library-of-beautifully-animated-react-ui-components-kcm)
- ScrollX UI announced on Dev.to (60+ animated components, open source) with no metrics — [DEV](https://dev.to/jqueryscript/scrollx-ui-animated-ui-components-for-modern-nextjs-apps-lim)
- 21st.dev author page shows Aceternity UI with 52,338 views and 10,815 usages on 21st.dev (a component marketplace, a different but relevant channel) — [21st.dev authors](https://21st.dev/authors)
- A targeted search for Dev.to case studies with views and signups returned nothing usable — [search note, no source]

### Inferences
- Treat Dev.to/Hashnode as cheap syndication of the liquid-glass technical write-up (canonical URL on sunui.synvize.com), not as a primary channel. 21st.dev is the more measurable "marketplace" channel worth listing free blocks on.

### Gaps
- Dev.to, Hashnode, Medium referral numbers for UI libraries: no public data found.

## Q5. GitHub: awesome lists, trending, stars to traffic

### Takeaway
awesome-shadcn-ui accepts freemium projects (free tier must be genuinely usable, paid tier must be disclosed) via a web form that opens the PR; fully paid closed products are rejected. React Bits shows the upside of a free open-source animated library: ~1,000 stars in a week, 30k+ by early 2026, near 40k by mid 2026, but almost zero revenue until sponsorship and a Pro tier.

### Cited Findings
- awesome-shadcn-ui criteria: about shadcn/ui, free to use (freemium OK if the free tier is genuinely usable, paid tier stated in description), working link, one concrete sentence, no duplicates; submit through the form at awesomeshadcn.dev (opens the PR) or a PR, one resource per PR; categories include Libs and Components, Registries, Animations, Boilerplates/Templates; 115 open PRs at fetch time (backlog) — [CONTRIBUTING.md](https://github.com/birobirobiro/awesome-shadcn-ui/blob/main/CONTRIBUTING.md)
- React Bits: ~1,000 stars in just over a week (Jan 2025) — [DEV](https://dev.to/davidhaz/introducing-react-bits-a-library-of-beautifully-animated-react-ui-components-kcm); passed 30k stars, revenue essentially zero until sponsorships, React Bits Pro launching February 2026 as a separate larger collection while existing components stay free; SplashCursor was the component that drew early attention — [Motion Magazine interview](https://motion.dev/magazine/interview-david-haz-creator-of-react-bits); close to 40,000 stars and 130+ components by June 2026 — [GitNation React Summit talk](https://gitnation.com/contents/react-bits-the-art-of-standout-ui); PH describes it as the most starred React GitHub project of 2025 — [Product Hunt](https://www.producthunt.com/p/react-bits-pro)
- The interview names no Reddit, trending or YouTube strategy; no marketing strategy described — [Motion Magazine](https://motion.dev/magazine/interview-david-haz-creator-of-react-bits)

### Inferences
- SunUI should submit to awesome-shadcn-ui under Registries and Animations now (75 free MIT blocks qualify; disclose Pro). A single standout component (React Bits' SplashCursor, SunUI's liquid-glass nav) carries discovery; build the post and repo README around it.
- Stars alone do not convert to revenue (React Bits near zero until Pro); the free repo must link clearly to Pro scenes.

### Gaps
- awesome-tailwindcss and awesome-react-components contribution rules: CONTRIBUTING file 404'd; not verified. How Magic UI, Aceternity, Animata got listed: not found. Stars-to-visits ratios: no public data.

## Q6. Discord communities: promotion rules

### Takeaway
Reactiflux allows project announcements only in #i-built-this (and writing in #i-wrote-this), shares once per milestone, every two weeks at most for episodic content, and does not share paywalled products unless asked. shadcn, Tailwind and Next.js Discord rules were not retrieved.

### Cited Findings
- Reactiflux: #i-built-this for side projects, libraries and indie launches; #i-wrote-this for writing and streams; episodic content once every 2 weeks; paywalled books/courses not shared unless another member asks; promoting outside communities generally not allowed; commercial behaviour may get a hostile reaction — [Reactiflux promotion](https://reactiflux.com/promotion)

### Inferences
- Post the free blocks (not the Founding offer) once in Reactiflux #i-built-this around the launch week; post again only for a real milestone.

### Gaps
- shadcn/ui, Tailwind Labs and Next.js Discord promotion rules: not fetched in this session; check each server's #rules channel before posting.
