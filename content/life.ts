// Facts from Haikal's own record. Nothing here is estimated: a missing year stays missing.
export type Award = { medal: 'gold' | 'silver' | 'bronze' | 'none'; front: string; title: string; detail: string; year?: string };
export const awards: Award[] = [
  { medal: 'gold', front: 'Gold', title: 'OSI 2026', detail: 'Jakarta City, English and literacy', year: '2026' },
  { medal: 'none', front: 'Finalist', title: 'KOSSMI Robotics', detail: 'Provincial finalist, high school level', year: '2026' },
  { medal: 'gold', front: 'Gold', title: 'OSI 2025', detail: 'Jakarta City', year: '2025' },
  { medal: 'gold', front: 'Gold', title: 'GAMA Competition', detail: 'Gold medal', year: '2025' },
  { medal: 'silver', front: 'Silver', title: 'National Student Olympiad', detail: 'Silver medal', year: '2025' },
  { medal: 'bronze', front: 'Bronze', title: 'OSBASNAS', detail: 'National level, English and literacy', year: '2025' },
  { medal: 'bronze', front: 'Bronze', title: 'OSI 2025, province', detail: 'DKI Jakarta', year: '2025' },
  { medal: 'none', front: '1st', title: 'LCC, Universitas Indonesia', detail: 'Faculty of Metallurgical Engineering', year: '2025' },
  { medal: 'none', front: 'Ambassador', title: 'Literacy Ambassador', detail: 'West Java', year: '2024' },
  { medal: 'none', front: 'Champion', title: 'Youth Red Cross, overall', detail: 'Greater Jakarta, intermediate level' },
  { medal: 'none', front: '1st', title: 'Youth Red Cross, evacuation', detail: 'Greater Jakarta, intermediate level' },
  { medal: 'none', front: '3rd', title: 'LPP Youth Red Cross', detail: 'Greater Jakarta' },
  { medal: 'none', front: '1st', title: 'English speech', detail: 'School contest' },
  { medal: 'none', front: '1st', title: 'English storytelling', detail: 'School contest' },
];

export const roles: { years: string; items: { role: string; place: string }[] }[] = [
  { years: 'Now', items: [
    { role: 'Head of Robotics', place: 'SMKIT As-Syifa' },
  ] },
  { years: '2026 to 2027', items: [
    { role: 'Head of Language Ambassadors', place: 'SMKIT As-Syifa' },
    { role: 'Head of Education', place: 'FKOS Subang, the student council forum' },
  ] },
  { years: '2026', items: [
    { role: 'Project Manager', place: 'Teacher Day' },
    { role: 'Project Manager', place: 'Language Festival' },
    { role: 'Head of Consumption and Health', place: 'ASFERA' },
    { role: 'Head of Consumption', place: 'S2LF' },
  ] },
  { years: '2025 to 2026', items: [
    { role: 'Head of the INMATEK Division', place: 'Student council, SMKIT As-Syifa' },
    { role: 'Treasurer and Events', place: 'Language Ambassadors, SMKIT As-Syifa' },
  ] },
  { years: '2022 to 2023', items: [
    { role: 'Head of the Language Division', place: 'Student council, Bina Qurani' },
    { role: 'Head of the Youth Red Cross', place: 'Bina Qurani' },
  ] },
];

export const volunteering = [
  { title: 'Teaching', place: 'SLB YPLB Nusantara, Depok', text: 'I taught and mentored students with special needs, together with Rumah Kencana.' },
  { title: 'Environment', place: 'Plaza Patriot, Bekasi', text: 'I joined Go Green “GG Beraksi”, an environmental campaign.' },
  { title: 'Friday charity', place: 'BIEFEFBERKAH', text: 'A Friday charity, together with friends.' },
];

// Home first. The other places are cities, not the exact address of a school.
export const pins = [{ name: 'Indonesia', lat: -6.3, lon: 106.8 }, { name: 'Malaysia', lat: 3.14, lon: 101.69 }, { name: 'Singapore', lat: 1.35, lon: 103.82 }];

export const abroad = [
  { place: 'Malaysia', text: 'International Islamic School Malaysia', year: '2026', at: ['Malaysia'] },
  { place: 'Kuala Lumpur', text: 'International Islamic School Spectrum', at: ['Malaysia'] },
  { place: 'Singapore', text: 'Orchid Park Secondary School', at: ['Singapore'] },
  { place: 'Singapore and Malaysia', text: 'Immersion program with university visits and Beaconhouse', at: ['Singapore', 'Malaysia'] },
];

// Only words a person really said and agreed to show, with their name. The section stays away while this is empty.
export type Quote = { text: string; name: string; role: string };
export const quotes: Quote[] = [];

export const education = [
  { place: 'SMKIT As-Syifa Boarding School', text: 'Subang, 2025 to 2028' },
  { place: 'Bina Qurani Boarding School', text: 'Bogor, 2022 to 2025' },
];

// `say` is the same line in each language. In Japanese the spaces only mark where the line may break.
export const languages = [
  { place: 'Indonesian', text: 'Fluent', code: 'id', say: 'Saya mencari tempat magang.' }, { place: 'English', text: 'Fluent', code: 'en', say: 'I am looking for an internship.' },
  { place: 'Japanese', text: 'Basic', code: 'ja', say: 'インターンシップを 探しています。' }, { place: 'German', text: 'Basic', code: 'de', say: 'Ich suche ein Praktikum.' },
];

// Facts from his CV and the certificates. A paper is shown only where he has given one.
export const training: { title: string; place: string; text?: string; paper?: { src: string; href: string; name: string } }[] = [
  { title: 'Internet of Things Competition', place: 'ITechno Cup 2026, Politeknik Negeri Jakarta', text: 'I took part from 17 August to 29 September 2026.', paper: { src: 'itechno', href: '/certificates/itechno.webp', name: 'ITechno Cup' } },
  { title: 'Laravel web development', place: 'Sanbercode, 10 January to 6 February 2026', text: 'From PHP and MySQL basics to deploying a Laravel project.', paper: { src: 'laravel', href: 'https://sanbercode.com/certificate/in/ba8ac3e1-ae46-4320-99e2-0a6d23161ce2', name: 'Laravel' } },
  { title: 'Mobile apps with Flutter', place: 'Sanbercode', text: 'Nonton Yuk was my final project.' },
  { title: 'Orbit Youth Leadership Bootcamp', place: 'B.J. Habibie' },
];

// Facts from the certificate. `crop` is the part of a photo that stays when it is printed on the badge: 0 its left side, 1 its right side.
// Every second photo is on the back of the badge, so their number stays even.
export const devfest = {
  title: 'DevFest Bandung 2026',
  text: 'On 19 December 2026 I went to DevFest Bandung, the yearly developer conference of Google Developer Group Bandung. The theme was “Tech Meets Human”.',
  verify: 'https://tickets.gdgbandung.com/certificates/76cc6e05-88df-4375-88db-4e0391ec7975',
  photos: [
    { src: 'names', text: 'My name on the wall', alt: 'Haikal in front of a wall of printed names. Next to him it says Haikal Peto', crop: 1 },
    { src: 'badge', text: 'My badge', alt: 'An attendee badge with the name Haikal Peto Cendekia on a blue and white lanyard', crop: 0.5 },
    { src: 'session', text: 'Setting up Google Cloud', alt: 'A laptop in the conference hall with the DevFest Bandung 2026 page open', crop: 0.4 },
    { src: 'banners', text: 'The DevFest banners', alt: 'Two DevFest Bandung banners from Google Developer Group Bandung', crop: 0.3 },
  ],
};
