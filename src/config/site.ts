// Single source of truth for site-wide values.
// Every booking CTA on the site reads CALENDAR_URL from here (handoff §3.4).

export const CALENDAR_URL = '/strategy-session/';
// Google appointment page, kept as the backup link inside the booking widget.
export const BOOKING_FALLBACK_URL = 'https://calendar.app.google/Gs3wwT6qpSmenUoq9';
export const CTA_LABEL = 'Book a Strategy Session';
export const HEADER_CTA_LABEL = 'Get Your Growth Strategy';

export const SITE_URL = 'https://www.terrayn.com';
export const SITE_NAME = 'Terrayn';
export const LEGAL_NAME = 'Terrayn, Co.';

export const CONTACT = {
  email: 'office@terrayn.com',
  phoneDisplay: '(720) 383-4412',
  phoneE164: '+17203834412',
  street: '334 Budfield Street, Suite 134',
  city: 'Johnstown',
  region: 'PA',
  postalCode: '15904',
  country: 'US',
};

export const SOCIALS = [
  { name: 'Facebook', url: 'https://www.facebook.com/terrayndigital/' },
  { name: 'X', url: 'https://x.com/terrayndigital1' },
  { name: 'Instagram', url: 'https://www.instagram.com/terrayn.tech/' },
  { name: 'YouTube', url: 'https://www.youtube.com/@terrayn/' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/terrayn/' },
];

// Organization / LocalBusiness description (content brief §3.6, suggested wording).
// Listed in TODO-KEVIN.md for approval; it is not visible copy, so it is not an inline TODO.
export const ORG_DESCRIPTION =
  'Terrayn is a growth marketing partner for local and growth-stage businesses, offering HyperLocal SEO, websites, reviews, and paid search.';

export const LOGO = '/assets/brand/terrayn-logo-white.png';
export const LOGO_DARK = '/assets/brand/terrayn-logo-black.png';

// Analytics: off until Kevin confirms which tags carry over (handoff §1.5, §7 item 5).
// Set GTM_ID to 'GTM-WPNNCP3' to enable Google Tag Manager; GA4, Meta, LinkedIn and
// Lucky Orange should then be fired from GTM rather than hard-coded.
export const GTM_ID: string | null = 'GTM-WPNNCP3';

export type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

// Header nav (handoff §2.1). Industry order: Local first per content brief §2.1;
// handoff lists Cannabis first. Open decision, see TODO-KEVIN.md item 4.
export const NAV: NavItem[] = [
  {
    label: 'Our Services',
    href: '/services/',
    children: [
      { label: 'HyperLocal', href: '/services/hyperlocal/' },
      { label: 'Organic SEO', href: '/services/organic-seo/' },
      { label: 'Website Design & Development', href: '/services/website-design-development/' },
      { label: 'Content Marketing', href: '/services/content-marketing/' },
      { label: 'eCommerce/Menu Optimization', href: '/services/ecommerce-menu-optimization/' },
      { label: 'Reputation Management', href: '/services/reputation-management/' },
      { label: 'SMS & Loyalty Programs', href: '/services/sms-loyalty-programs/' },
      { label: 'Paid Advertising', href: '/services/paid-advertising/' },
    ],
  },
  {
    label: 'Industries',
    href: '/industries/',
    children: [
      { label: 'Local & Growth-Stage Businesses', href: '/industries/local-growth-stage-businesses/' },
      { label: 'Cannabis & Regulated Brands', href: '/industries/cannabis-regulated-brands/' },
    ],
  },
  {
    label: 'Resources',
    href: '/blog/',
    children: [
      { label: 'Blog', href: '/blog/' },
      { label: 'Case Studies', href: '/case-studies/' },
      { label: 'Local Service Ads Cost Guide', href: '/lsa-ads/' },
      { label: 'FAQ', href: '/faq/' },
    ],
  },
  {
    label: 'About',
    href: '/who-we-are/',
    children: [
      { label: 'Who We Are', href: '/who-we-are/' },
      { label: 'Partners', href: '/partners/' },
      { label: 'Pricing', href: '/pricing/' },
      { label: 'Careers', href: '/careers/' },
      { label: 'Contact', href: '/contact/' },
    ],
  },
];

export const SERVICES = NAV[0].children!;

export const FOOTER_COLUMNS = [
  {
    title: 'Industries',
    links: [
      { label: 'All industries', href: '/industries/' },
      { label: 'Local & Growth-Stage Businesses', href: '/industries/local-growth-stage-businesses/' },
      { label: 'Cannabis & Regulated Brands', href: '/industries/cannabis-regulated-brands/' },
    ],
  },
  {
    title: 'Services',
    links: [{ label: 'All services', href: '/services/' }, ...SERVICES],
  },
  {
    title: 'Company',
    links: [
      { label: 'Who We Are', href: '/who-we-are/' },
      { label: 'Partners', href: '/partners/' },
      { label: 'Pricing', href: '/pricing/' },
      { label: 'Contact', href: '/contact/' },
      { label: 'Careers', href: '/careers/' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blog/' },
      { label: 'Case Studies', href: '/case-studies/' },
      { label: 'FAQ', href: '/faq/' },
      { label: 'Local Service Ads guide', href: '/lsa-ads/' },
      { label: 'Book a Strategy Session', href: '/strategy-session/' },
      { label: 'Site map', href: '/sitemap/' },
    ],
  },
];

export const LEGAL_LINKS = [
  { label: 'Privacy Policy', href: '/privacy-policy/' },
  { label: 'Terms & Conditions', href: '/terms-conditions/' },
  { label: 'Earnings Disclaimer', href: '/earnings-disclaimer/' },
];

// Strings that must never ship (content brief §2.4, §7.2).
export const BANNED_STRINGS = [
  'leadconnectorhq',
  'gohighlevel',
  'msgsndr',
  'hubspot',
  'hs-meeting',
  'jack-shirk',
  'trevor-shirk',
  'intro-call-q3-2024',
  'kevin-haller-personal-calendar',
];
