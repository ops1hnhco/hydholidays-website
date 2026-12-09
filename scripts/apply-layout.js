// Writes the shared site layout into every page: icon and font links in <head>, the skip link, header,
// footer and the Call / WhatsApp bar. Package pages and blog posts copy their layout from packages.html
// (scripts/build-package-pages.js, marketing/blog.js), so run this before those generators.
//   node scripts/apply-layout.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');

const ICONS = '<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml">'
  + '<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest"><meta name="theme-color" content="#faf7f0">';
const FONTS = '<link rel="preload" href="/fonts/figtree-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/gloock-latin.woff2" as="font" type="font/woff2" crossorigin>';

const NAV = [
  ['packages.html', 'Packages'],
  ['hotels.html', 'Hotels &amp; Transfers'],
  ['travel-assistant.html', 'Trip Planner'],
  ['blog.html', 'Blog'],
  ['about.html', 'About'],
  ['contact.html', 'Contact'],
];
const phoneIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
const waIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/></svg>';

const topIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

const header = current => `<div class="progress" aria-hidden="true"><span></span></div>
<a class="skip" href="#top">Skip to content</a>
<header><div class="wrap">
  <a class="brand" href="./"><img class="seal" src="images/brand/seal-96.webp" alt="" width="48" height="48"><span class="brand-name"><span class="bn-1">Hyderabad</span> <span class="bn-2">Holidays Co.</span></span><span class="sr-only">, home</span></a>
  <button class="menu-btn" type="button" id="menu" aria-expanded="false" aria-controls="nav"><span class="mb-ico" aria-hidden="true"></span><span class="mb-txt">Menu</span></button>
  <nav id="nav" aria-label="Main"><ul>${NAV.map(([h, t]) => `<li><a href="${h}"${h === current ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}<li class="nav-cta"><a href="contact.html#enquire" data-plan>Plan my trip</a></li></ul></nav>
  <a class="btn cta" href="contact.html#enquire" data-plan>Plan my trip</a>
</div></header>`;
// Menu comes before the links so that Tab moves from it straight into the open panel; CSS shows it last in the bar.

const FOOTER = `<footer><div class="wrap">
  <div class="ft-brand"><a class="brand" href="./"><img class="seal" src="images/brand/seal-128.webp" alt="" width="64" height="64" loading="lazy"><span class="brand-name">Hyderabad Holidays Co. <small>Travel &amp; Holiday Services</small></span><span class="sr-only">, home</span></a><p class="about-line">Domestic and international tour packages, planned at our office in KPHB, Kukatpally.</p></div>
  <div><p class="ft-title">Packages</p><ul><li><a href="packages.html?r=in">Domestic packages</a></li><li><a href="packages.html?r=intl">International packages</a></li><li><a href="honeymoon-packages-from-hyderabad.html">Honeymoon trips</a></li><li><a href="family-holiday-packages-from-hyderabad.html">Family holidays</a></li><li><a href="pilgrimage-tours-from-hyderabad.html">Pilgrimage tours</a></li><li><a href="budget-tour-packages-from-hyderabad.html">Trips under ₹15,000</a></li><li><a href="pricing.html">How pricing works</a></li></ul></div>
  <div><p class="ft-title">Destinations</p><ul><li><a href="kashmir-tour-packages-from-hyderabad.html">Kashmir</a></li><li><a href="kerala-tour-packages-from-hyderabad.html">Kerala</a></li><li><a href="goa-tour-packages-from-hyderabad.html">Goa</a></li><li><a href="andaman-tour-packages-from-hyderabad.html">Andaman</a></li><li><a href="himachal-shimla-manali-packages-from-hyderabad.html">Shimla &amp; Manali</a></li><li><a href="south-india-hill-station-packages-from-hyderabad.html">Ooty, Coorg &amp; Mysore</a></li><li><a href="europe-tour-packages-from-hyderabad.html">Europe</a></li></ul></div>
  <div><p class="ft-title">Plan</p><ul><li><a href="travel-assistant.html">Trip planner</a></li><li><a href="hotels.html">Hotels &amp; transfers</a></li><li><a href="blog.html">Travel news</a></li><li><a href="faq.html">FAQs</a></li></ul></div>
  <div><p class="ft-title">Company</p><ul><li><a href="about.html">About us</a></li><li><a href="contact.html">Contact us</a></li><li><a href="terms.html">Terms &amp; conditions</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="refund.html">Cancellation &amp; refund</a></li><li><a href="shipping.html">Service delivery</a></li><li><a href="disclaimer.html">Disclaimer</a></li><li><a href="credits.html">Photo credits</a></li></ul></div>
  <div><p class="ft-title">Visit or call</p><ul><li><a href="tel:+917075040406">+91 70750 40406</a></li><li><a class="wa-link" href="https://wa.me/917075040406" target="_blank" rel="noopener">WhatsApp us</a></li><li><a href="mailto:contact@hydholidays.com">contact@hydholidays.com</a></li><li>Flat No. 406, 4th Floor, Gayathri Residency, KPHB 6th Phase Road, near MedPlus, Kukatpally, Hyderabad, Telangana 500085</li><li>Mon–Sat, 10:00–19:30</li></ul></div>
  <div class="legal"><span>© 2026 Hyderabad Holidays Co. · GSTIN 36APXPL3799R1ZC</span><span>Prices shown are starting prices per person. Your written quote is final.</span></div>
</div></footer>
<nav class="mbar" aria-label="Contact us"><a class="call" href="tel:+917075040406" aria-label="Call us on +91 70750 40406">${phoneIcon}<span>Call</span></a><a class="wa" href="https://wa.me/917075040406" target="_blank" rel="noopener" aria-label="WhatsApp us">${waIcon}<span>WhatsApp</span></a><button type="button" class="quote" data-plan>Get a quote</button><button type="button" class="totop" aria-label="Back to top">${topIcon}</button></nav>`;
// On phones (style.css, max-width 700px) .mbar is a bar along the bottom: Call · WhatsApp · Get a quote, with the
// package's starting price on package pages (added by app.js). On larger screens it stays two round buttons.

const currentFor = f => {
  if (f.startsWith('blog/')) return 'blog.html';
  // package pages, destination and theme hubs (…-from-hyderabad.html) and pricing belong to Packages
  if (/-tour-package\.html$|-from-hyderabad\.html$/.test(f) || f === 'pricing.html') return 'packages.html';
  return NAV.some(([h]) => h === f) ? f : '';
};

const files = fs.readdirSync(root).filter(f => f.endsWith('.html'))
  .concat(fs.existsSync(path.join(root, 'blog')) ? fs.readdirSync(path.join(root, 'blog')).filter(f => f.endsWith('.html')).map(f => 'blog/' + f) : []);
let n = 0;
for (const f of files) {
  const file = path.join(root, f);
  let s = fs.readFileSync(file, 'utf8');
  if (!s.includes('<header>')) continue;
  const before = s;
  // <head>: icons, fonts, social image, theme colour
  s = s.replace(/<link rel="icon"[^>]*>(<link rel="icon"[^>]*>)?(<link rel="apple-touch-icon"[^>]*>)?(<link rel="manifest"[^>]*>)?<meta name="theme-color"[^>]*>/, ICONS)
    .replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com"><link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n?/, '')
    .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/css2[^"]*">|<link rel="preload" href="\/fonts\/figtree-latin\.woff2"[^>]*><link rel="preload" href="\/fonts\/gloock-latin\.woff2"[^>]*>/, FONTS)
    .replace(/(<meta property="og:image" content=")https:\/\/www\.hydholidays\.com\/logo\.png/, '$1https://www.hydholidays.com/images/brand/og-default.jpg')
    .replace('<meta name="twitter:card" content="summary">', '<meta name="twitter:card" content="summary_large_image">')
    .replace(/"logo":"https:\/\/www\.hydholidays\.com\/logo\.png","image":"https:\/\/www\.hydholidays\.com\/logo\.png"/, '"logo":"https://www.hydholidays.com/images/brand/icon-512.png","image":"https://www.hydholidays.com/images/brand/og-default.jpg"');
  // body: skip link + header, footer + contact bar
  s = s.replace(/(<div class="progress"[^>]*><span><\/span><\/div>\s*)?(<a class="skip"[^>]*>[^<]*<\/a>\s*)?<header>[\s\S]*?<\/header>/, header(currentFor(f)))
    .replace(/<footer>[\s\S]*?<\/footer>\s*<(div|nav) class="mbar"[\s\S]*?<\/\1>(?=<script|\s*<script)/, FOOTER);
  if (s !== before) { fs.writeFileSync(file, s); n++; }
}
console.log(`Layout applied to ${n} of ${files.length} pages.`);
