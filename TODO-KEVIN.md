# Open Items for Kevin

The site builds and passes QA in preview mode. `npm run build:prod` fails until every item marked in page copy below is resolved, by design: the production build must contain zero TODO markers.

## Decisions

1. **GitHub repo.** Which existing repo should this go into? I will push to a new branch, not main.
2. **Analytics.** GTM is off (`GTM_ID = null` in `src/config/site.ts`). Send the GTM or GA4 ID to turn it on.
3. **Client logos.** The logo strips use client logos (Vets Junk Removal, K9 Nanni, Big Buck Gun Shop, English Rentals, InkBlasters, Higher Love, Cloud, Timber, Native Roots, Key, From the Earth). Confirm written approval for each.
4. **TRUE PARTNERS quote.** The homepage credits it to Alex Thomas (Bloom Montana); legacy pages credit David Craig. The rebuild uses Alex Thomas.
5. **Campaign count.** The industries hub said 600+, other pages say 700+. The rebuild uses 700+.
6. **Google Verified badge date.** The link says August 2025, the text says October 2025.
7. **Calendar embed.** `/strategy-session/` uses a button. An inline embed needs the full Google appointment schedule URL (the short link cannot be iframed).
8. **Newsletter.** Removed (it was a GHL/HubSpot form). Say if you want a replacement.
9. **`/google-business-profile-suspension-for-dispensaries/`.** Empty post (79 words). Held out of the build. Write it, or 301 it.
10. **`/?page_id=10`.** Cannot be redirected through `_redirects` (query strings are ignored); the link is removed from the nav.
11. **Legal address.** Privacy Policy and Terms list 66 S Logan St, Denver. Site NAP is 606 Liberty Ave, Pittsburgh. Confirm which is the legal address.
12. **Local page cannabis mentions.** `/industries/local-growth-stage-businesses/` keeps its required link to the cannabis lane and the proving-ground paragraph. QA allows those mentions on that page only.
13. **Redirect review.** `_redirects` has the 51 rules from the handoff plus no-trailing-slash variants. Check before launch.

## Primary keywords to pull from Semrush (46 pages)

These pages have `primary_keyword: "[TODO: pull Semrush before finalizing]"` in frontmatter. It does not render on the page, so it does not block the build, but it should be set before launch. I can pull these with the Semrush connector if you want.

`/best-dispensary-software/`, `/boost-seo-community-content-tips/`, `/budtender-training/`, `/can-dispensaries-advertise-on-google/`, `/cannabis-ai-tools-for-growth/`, `/cannabis-customer-lifetime-value/`, `/cannabis-data-analytics/`, `/cannabis-dispensary-loyalty-program-strategies/`, `/cannabis-ecommerce-marketplaces/`, `/cannabis-market-research/`, `/cannabis-marketing-help-for-dispensaries/`, `/cannabis-marketing/`, `/customer-experience-dispensary/`, `/dispensary-advertising-reference-guide/`, `/dispensary-branding/`, `/dispensary-customer-education/`, `/dispensary-ecommerce-optimization/`, `/dispensary-google-reviews/`, `/dispensary-kpis-metrics/`, `/dispensary-marketing-ideas-for-business-growth/`, `/dispensary-online-marketing-best-practices/`, `/dispensary-point-of-sale-optimization/`, `/dispensary-website-optimization/`, `/faq-schema-for-dispensaries/`, `/holiday-marketing-tips-for-dispensaries/`, `/how-to-get-your-metrc-api-key/`, `/how-to-increase-your-dispensarys-aov/`, `/how-to-make-your-dispensary-stand-out/`, `/how-to-write-blogs-for-seo/`, `/importance-of-product-focused-blog-posts-for-your-cannabis-dispensary/`, `/increase-dispensary-sales-with-schema/`, `/industries/cannabis-regulated-brands/`, `/inventory-management-in-2025-real-solutions-for-modern-problems/`, `/local-marketing-strategies-for-dispensaries/`, `/seo-blogs-in-dispensary-marketing/`, `/services/ecommerce-menu-optimization/`, `/social-media-for-cannabis-companies/`, `/steps-to-success-in-dispensary-marketing/`, `/unlocking-the-power-of-seo-content-our-small-business-growth-guide/`, `/use-cannabis-seo-services-to-dominate-local-search-results/`, `/using-an-event-calendar-to-maximize-your-dispensarys-reach/`, `/what-congress-just-did-to-your-hemp-products-business/`, `/what-dispensary-operators-get-wrong-about-digital-marketing/`, `/why-clicks-actually-matter/`, `/why-dispensaries-need-a-specialized-canna-marketing-agency/`, `/why-your-google-business-profile-is-your-biggest-asset/`

## Items in page copy (82)

| Page | Item |
| --- | --- |
| `/420-marketing-ideas/` | add "Updated for April 20, 2027" only after the content is refreshed for next year |
| `/best-dispensary-software/` | verify every product, vendor name, and link below is current, and disclose partner relationships (for example Dutchie and SpringBig) where those products are listed |
| `/cannabis-marketing-help-for-dispensaries/` | describe Terrayn's onboarding, for example an audit and strategy session first, then Google Business Profile and site fixes, then content and reporting, with the actual timing |
| `/cannabis-marketing/` | re-source the Weedmaps 2024 Consumer Insights citation or remove it |
| `/careers/` | list open roles, or keep this note only |
| `/case-studies/bloom/` | pilot time window and data source |
| `/case-studies/bloom/` | client permission to publish these named results |
| `/case-studies/chalice-farms-dispensary/` | the services used and the engagement dates |
| `/case-studies/chalice-farms-dispensary/` | sourced results and date range, or keep this study without a results section |
| `/case-studies/cinder-dispensary/` | choose (A) a full study from your input, (B) keep this short honest version with the services provided, or (C) noindex until content exists |
| `/case-studies/from-the-earth/` | store count and size |
| `/case-studies/from-the-earth/` | sourced numbers and date range for these results |
| `/case-studies/from-the-earth/` | testimonial approved to republish |
| `/case-studies/green-solution-dispensaries/` | public disclosure of the exit and permission to name the client |
| `/case-studies/green-solution-dispensaries/` | who, where, size, and medical or recreational, or remove this section |
| `/case-studies/green-solution-dispensaries/` | the services used and the years of the engagement |
| `/case-studies/green-solution-dispensaries/` | these figures and how to describe Terrayn's role; the brief recommends "grew alongside" rather than "caused" |
| `/case-studies/house-of-green-dispensary/` | Anchorage location and client details |
| `/case-studies/house-of-green-dispensary/` | the services used and the engagement dates |
| `/case-studies/house-of-green-dispensary/` | sourced numbers and date range |
| `/case-studies/` | public disclosure |
| `/contact/` | office hours and time zone; the live page says 9 to 5 MST for a Pittsburgh office |
| `/dispensary-websites/` | describe the current Terrayn build stack and whether to name the menu providers |
| `/faq/` | the live pricing page lists Lite $500, Pro $1,500, and Elite $3,500 per location per month; publish only if current |
| `/faq/` | ownership and hosting terms for the static, agentically built sites |
| `/faq/` | build time for the agentically built sites; the live page says less than one week |
| `/` | 700+ campaigns, and written approval to show these client logos |
| `/` | $100M+, 700+, and 10 yrs before these ship |
| `/` | client permission to publish named results |
| `/` | these three testimonials are still approved to republish |
| `/industries/cannabis-regulated-brands/` | $100M+, 700+, and 10 years before these ship |
| `/industries/cannabis-regulated-brands/` | 10 years and hundreds of dispensaries |
| `/industries/cannabis-regulated-brands/` | public disclosure of the exit |
| `/industries/cannabis-regulated-brands/` | testimonials approved to republish |
| `/industries/local-growth-stage-businesses/` | the share of online revenue from Google Business Profile traffic, or drop this stat |
| `/industries/local-growth-stage-businesses/` | 4X+ figure and permission to name the client |
| `/industries/local-growth-stage-businesses/` | typical time to first results for local service clients |
| `/lsa-ads/` | source for the 23 to 35% figure |
| `/lsa-ads/` | source for the 40 to 60% seasonal spike |
| `/lsa-ads/` | source for these baseline ranges |
| `/lsa-ads/` | rollout date, the live article says October 2025 and the linked announcement is from August 2025 |
| `/lsa-ads/` | source for the Northeast HVAC figures |
| `/lsa-ads/` | source for the regional ranges |
| `/lsa-ads/` | source for the $53 and $104 averages |
| `/lsa-ads/` | source for every figure in this table |
| `/lsa-ads/` | the live article also cites an $85 profitability threshold and $8,000 to $15,000 roofing jobs without a source |
| `/lsa-ads/` | source for the city and market figures below |
| `/lsa-ads/` | the live article cites moving from 35% to 50% booking as a 30% cost reduction |
| `/lsa-ads/` | the live article cites 10 to 15% incentives and a 60%+ close rate without a source |
| `/lsa-ads/` | the live article recommends a 25 to 30% increase without a source |
| `/lsa-ads/` | source for these ranges |
| `/partners/` | partner inquiries go to office@ or to your own address |
| `/partnerships/springbig-certified/` | attribution for this testimonial (name and company) |
| `/pricing/` | all prices on this page are current; they are carried over from the live page |
| `/pricing/` | what each package includes; the live page lists prices only |
| `/privacy-policy/` | legal address; the site NAP is 606 Liberty Ave Suite 300, Pittsburgh, PA 15222 |
| `/services/content-marketing/` | use +191% or "almost 200%", one figure only |
| `/services/ecommerce-menu-optimization/` | Dutchie Preferred Marketing Partner status |
| `/services/ecommerce-menu-optimization/` | scope of online booking and service-request work for local businesses |
| `/services/ecommerce-menu-optimization/` | pick one figure for the multi-location partner, the live page shows both a 65% increase in transactions and an 88% lift in revenue |
| `/services/hyperlocal/` | Yext offering, partner status, and wording |
| `/services/hyperlocal/` | public disclosure and permission to name the client |
| `/services/hyperlocal/` | client permission to publish named results |
| `/services/` | public disclosure of the $140M exit and permission to name the client |
| `/services/organic-seo/` | 700+ campaigns |
| `/services/paid-advertising/` | LSA management scope |
| `/services/paid-advertising/` | 4X+ figure and permission to name the client |
| `/services/reputation-management/` | show the current Google rating and count at publish |
| `/services/reputation-management/` | IMAGE review screenshots, supplied by Kevin |
| `/services/sms-loyalty-programs/` | SpringBig Certified Partner wording |
| `/services/sms-loyalty-programs/` | 10X+ figure and permission to name the client |
| `/services/website-design-development/` | wording and claims for the agentically built offer, including build time, price, and what is included |
| `/services/website-design-development/` | the $6,540/day figure and its time frame |
| `/services/website-design-development/` | ownership and hosting terms for agentically built sites |
| `/services/website-design-development/` | build time for agentically built sites |
| `/strategy-session/` | call length |
| `/strategy-session/` | office hours and time zone |
| `/strategy-session/` | call length |
| `/terms-conditions/` | legal address; the site NAP is 606 Liberty Ave Suite 300, Pittsburgh, PA 15222 |
| `/use-cannabis-seo-services-to-dominate-local-search-results/` | proof points match the verified list in content brief §2.6 |
| `/who-we-are/` | IMAGE Kevin supplies a candid team photo |
| `/who-we-are/` | IMAGE Kevin supplies a founders or early days photo |
