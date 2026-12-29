// Makes public/haikal-peto-cendekia-cv.pdf from the same facts as the site. Run: node tools/cv.mjs
// The file is public, so it carries no phone number, birth date or address.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { abroad, awards, education, languages, roles, training, volunteering } from '../content/life.ts';
import { site } from '../content/site.ts';

const root = new URL('../public/', import.meta.url), web = 'https://hekallskibidi.github.io/portfolio';
const photo = readFileSync(new URL('haikal.webp', import.meta.url)).toString('base64');
const link = (url, text = url.replace('https://', '')) => `<a href="${url}">${text}</a>`;
const row = (left, right) => `<div class="row"><span>${left}</span><p>${right}</p></div>`;
const won = (test, show) => awards.filter(test).map(show).join('; ');
const medal = (kind) => won((a) => a.medal === kind, (a) => `<b>${a.title}</b> (${/medal$/.test(a.detail) ? a.year : a.detail})`);

const work = [
  ['TRASHION', `${web}/work/trashion`, 'robot boat, team lead of two', 'A camera on a servo searches the water for plastic. Once it recognises some, two motors drive the boat to it. I came up with the idea and concept, designed it and built it. Python, C++, Raspberry Pi 5, Arduino Uno. Provincial finalist, KOSSMI Robotics 2026.'],
  ['Nonton Yuk', 'https://github.com/hekallskibidi/nontonyuk', 'Android app, bootcamp final project', 'Finds TV series and keeps a watchlist for each account. Database rules keep every list private. 12 unit tests and 9 security tests pass. Flutter, Dart, GetX, Firebase Authentication, Cloud Firestore.'],
  ['Portfolio website', web, 'design and code', 'Built without an animation or 3D library: a WebGL shader, canvas drawings and plain CSS. It still reads as a normal page with CSS and JavaScript off. Next.js, React, TypeScript, Playwright tests.'],
  ['SIGNIFY', `${web}/work/signify`, 'smart glove, team lead up to the prototype', 'Turns finger movement into sound with flex sensors and a motion sensor. I led it to a prototype, then handed it to a friend who finished it.'],
];

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${site.name}, CV</title><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
body { margin: 0; width: 210mm; padding: 10mm 15mm 7mm; color: #17170f; font: 9pt/1.35 "Segoe UI", Arial, sans-serif; -webkit-print-color-adjust: exact }
a { color: #400016; text-decoration: none } p, h1, h2 { margin: 0 }
header { display: grid; grid-template-columns: 1fr 27mm; gap: 8mm; align-items: end; padding-bottom: 5mm; border-bottom: 1.6pt solid #001d00 }
header img { width: 27mm; border-radius: 1.6mm; display: block }
h1 { font-size: 27pt; line-height: 1; font-weight: 800; letter-spacing: -.025em; color: #001d00 }
.what { margin: 2.4mm 0; font-size: 11pt; font-weight: 600 }
.lead { margin-top: 4mm; max-width: 172mm }
h2 { margin: 2.6mm 0 .9mm; font-size: 11.6pt; line-height: 1.2; font-weight: 800; color: #400016 }
.job { margin-bottom: 1.6mm } .job span, .row span { color: #55554a }
.row { display: grid; grid-template-columns: 27mm 1fr; gap: 3mm; margin-bottom: .6mm }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 9mm }
</style><body>
<header><div><h1>${site.name}</h1><p class="what">Student developer. Looking for an internship (PKL), available now, in Jakarta and the cities around it.</p>
<p>${link(`mailto:${site.email}`, site.email)} &nbsp;|&nbsp; ${link(web)} &nbsp;|&nbsp; ${link(site.github)}</p></div>
<img src="data:image/webp;base64,${photo}" alt="Haikal"></header>
<p class="lead">IT student and head of robotics at SMKIT As-Syifa Boarding School. I build web pages, mobile apps and robots, and I have led student teams since junior high school. I want an internship in web or app development where experienced people review my code.</p>
<h2>Projects</h2>${work.map(([n, u, k, t]) => `<div class="job"><p><b>${link(u, n)}</b>, <span>${k}</span></p><p>${t}</p></div>`).join('')}
<h2>Skills</h2>
${row('Web', 'Next.js, React, TypeScript, HTML, CSS, WebGL and canvas. Laravel in a course project.')}
${row('Mobile', 'Flutter, Dart, Firebase')}
${row('Hardware', 'Raspberry Pi, Arduino, Python, C++, cameras, servos and motion sensors')}
${row('Also', 'UI and UX design, photo and video editing')}
${row('Courses', training.slice(1).map((t) => `<b>${t.title}</b>, ${t.place.split(',')[0]}`).join('; '))}
<h2>Leadership</h2>${roles.map((g) => row(g.years, g.items.map((r) => `<b>${r.role}</b>, ${r.place}`).join('; '))).join('')}
<h2>Awards</h2>
${row('Gold', medal('gold'))}${row('Silver', medal('silver'))}${row('Bronze', medal('bronze'))}
${row('First place', won((a) => a.front === '1st' || a.front === 'Champion', (a) => `<b>${a.title}</b>${a.year ? ` (${a.year})` : a.detail === 'School contest' ? ' (school)' : ''}`))}
${row('Also', won((a) => ['3rd', 'Ambassador'].includes(a.front), (a) => (a.front === '3rd' ? `<b>${a.title}</b>, third place` : `<b>${a.title}</b>, ${a.detail} ${a.year}`)))}
<div class="two"><div><h2>Education</h2>${education.map((e) => `<p><b>${e.place}</b>, ${e.text}</p>`).join('')}
<h2>Languages</h2><p>${languages.map((l) => `${l.place} (${l.text.toLowerCase()})`).join(', ')}</p></div>
<div><h2>Volunteering</h2>${volunteering.map((v) => `<p><b>${v.title}</b>, ${v.place}</p>`).join('')}
<h2>Immersion abroad</h2><p>${abroad.slice(0, 3).map((a) => `${a.text}${a.year ? ` (${a.year})` : ''}`).join('; ')}</p></div></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.setContent(html, { waitUntil: 'load' });
const tall = await page.evaluate(() => document.body.getBoundingClientRect().height / 3.7795);
if (tall > 297) throw new Error(`The CV is ${tall.toFixed(0)} mm tall. One page holds 297.`);
await page.pdf({ path: fileURLToPath(new URL(`.${site.cv}`, root)), preferCSSPageSize: true, printBackground: true, tagged: true });
if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
console.log(`${tall.toFixed(0)} of 297 mm used`);
await browser.close();
