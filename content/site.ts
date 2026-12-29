// Every fact on the page lives here. Never add a phone number, birth year or address.
// The folder the site lives in: empty on its own address, /portfolio on GitHub Pages (.github/workflows/pages.yml).
export const base = process.env.NEXT_PUBLIC_BASE ?? '';

export const site = {
  name: 'Haikal Peto Cendekia',
  url: 'https://hekallskibidi.github.io/portfolio', // the main address; the copies elsewhere point to it
  email: 'pchaikal54@gmail.com',
  github: 'https://github.com/hekallskibidi',
  linkedin: '', // TODO Haikal: add the URL. Hidden while empty.
  cv: `${base}/haikal-peto-cendekia-cv.pdf`, // made by tools/cv.mjs from these files
};

export const nav = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'skills', label: 'Skills' },
  { id: 'awards', label: 'Awards' },
  { id: 'life', label: 'Life' },
];

export const builds = ['hardware', 'software', 'prototypes'];

// Plain text, and the things he made with the project they belong to.
export const about: (string | { text: string; slug: string })[] = [
  'I am a student at SMKIT As-Syifa Boarding School, and I lead robotics there. I come up with the idea, work out the concept and build the robot. I have made a ',
  { text: 'robot boat', slug: 'trashion' }, ' that looks for plastic, a ', { text: 'glove', slug: 'signify' }, ' that reads how far a finger bends, and ', { text: 'apps', slug: 'nonton-yuk' },
  ' that run on a phone. I want an internship where my code gets reviewed by people who are better at it than me.',
];

// proof is the project page that shows the skill at work.
export const skills = [
  { name: 'Web', tools: 'Next.js, React, TypeScript, CSS', proof: 'this-website', text: 'Next.js, React, TypeScript and plain CSS, which is what this page runs on. A Laravel course project is on my GitHub.' },
  { name: 'Mobile', tools: 'Flutter, Dart, Firebase', proof: 'nonton-yuk', text: 'Flutter and Dart, with Firebase behind them. Nonton Yuk was my bootcamp final project. StrideStore is a sneaker shop with sign-in, a cart and live order history.' },
  { name: 'Robotics', tools: 'Raspberry Pi, Arduino', proof: 'trashion', text: 'Raspberry Pi and Arduino, wired to a camera, servos and motor drivers. Those parts became TRASHION.' },
  { name: 'Wearables', tools: 'Flex sensors, MPU6050', proof: 'signify', text: 'Flex sensors and an MPU6050 motion sensor on a glove, with sound and vibration as output. That one is SIGNIFY.' },
];

// Logos in public/tech, from github.com/gilbarbara/logos (CC0), css.svg from vscode-icons (MIT). Only tools with a project, a course or this site behind them.
export const tech = [
  ['nextjs', 'Next.js'], ['react', 'React'], ['flutter', 'Flutter'], ['raspberry-pi', 'Raspberry Pi'], ['typescript', 'TypeScript'], ['python', 'Python'], ['firebase', 'Firebase'], ['laravel', 'Laravel'],
  ['css', 'CSS'], ['playwright', 'Playwright'], ['dart', 'Dart'], ['arduino', 'Arduino'], ['github', 'GitHub'], ['c-plusplus', 'C++'], ['mysql', 'MySQL'], ['php', 'PHP'],
];

export const marquee = [['Robots', 'Gloves', 'Apps', 'Web pages'], ['Open to internships', 'Jakarta', 'Ready to start']];

export const notYet = [
  { name: 'ATTENDIA', text: 'school attendance by face recognition, still a concept' },
];

// The hero applies these one by one. globals.css has the matching html.r1 to html.r6 rules.
export const rules = [
  'body { background: #001D00 }',
  'h1 { height: 100svh }',
  '.i { background: #400016 }',
  'nav { position: fixed; border-radius: 16px }',
  'a { background: #ECE7DC; color: #101010 }',
  '.i { width: 100vw; animation-timeline: scroll() }',
];

// It starts with the letter I, because the I of the name opens and becomes this screen.
export const filmLine = 'I learn by making things that do something.';
