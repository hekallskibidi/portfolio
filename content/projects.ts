// Case study text. Only facts with a source: Haikal's own notes, or the public repo.
export type Chapter = { title: string; text: string };
export type Project = {
  slug: 'trashion' | 'signify' | 'nonton-yuk' | 'this-website';
  name: string; line: string; tryIt: string;
  lead: string; facts: [string, string][]; repo?: string;
  toy?: { title: string; note: string };
  clip?: { title: string; note: string; src: string; poster: string; width: number; height: number };
  story: Chapter[];
};

export const projects: Project[] = [
  {
    slug: 'trashion', name: 'TRASHION', tryIt: 'Throw something in',
    line: 'A robot boat that finds plastic on the water and drives to it.',
    lead: 'Trash plus vision: a boat that looks for plastic on the water, then drives to it.',
    facts: [
      ['Kind', 'Contest robot, provincial finalist at KOSSMI Robotics 2026'],
      ['Software', 'Python and C++'],
      ['Brains', 'Raspberry Pi 5, Arduino Uno'],
      ['Parts', 'Logitech C270 camera, one servo, two DC motors, L298N motor driver'],
    ],
    clip: { title: 'The real one, on the water', note: 'From our contest video. The camera turns until a cup floats by, then the boat goes after it. No sound.', src: '/trashion.mp4', poster: '/trashion.webp', width: 1280, height: 560 },
    toy: { title: 'Throw something in', note: 'A simulation of the idea. Click or tap the water to throw a cup there, or use the buttons. A leaf shows what the camera ignores.' },
    story: [
      { title: 'The problem', text: 'Plastic that lands in water drifts away, and somebody has to go out and find it. We wanted a small robot that does the finding.' },
      { title: 'How it works', text: 'A Raspberry Pi watches the camera picture while a servo turns the camera left and right. When it sees plastic, the camera stops and the Pi signals the Arduino. The Arduino passes that on to the motor driver, and two motors push the boat to the plastic.' },
      { title: 'A choice we made', text: 'The camera turns, not the boat. One servo lets it see far to both sides, and the motors only run when there is something to drive to. They also have a battery of their own: a LiPo pack for the motors, a power bank for the Raspberry Pi.' },
      { title: 'My part', text: 'I lead robotics at my school, and TRASHION was our entry for the KOSSMI Robotics contest. We were a team of two and I led it. I came up with the idea, worked out the concept, designed the robot and built it.' },
      { title: 'What went wrong', text: 'The camera kept getting objects wrong. We trained the model again with more photos, changed the setup around the camera, and made the robot react only when the model was sure enough. The body fought back too. The servo was weak for the job, the frame did not fit at first, and parts came loose.' },
      { title: 'What I learned', text: 'The photos matter more than the model. A camera can only recognise what its training photos have shown it.' },
    ],
  },
  {
    slug: 'signify', name: 'SIGNIFY', tryIt: 'Bend the fingers',
    line: 'A glove that turns finger movement into sound.',
    lead: 'A glove that feels how your fingers bend, so a gesture can become a sound.',
    facts: [
      ['Kind', 'Smart glove. I led it to the prototype, a friend finished it'],
      ['Senses', 'Flex sensors on the fingers, MPU6050 for how the hand is turned'],
      ['Answers with', 'DFPlayer Mini and a speaker, plus a vibration motor'],
    ],
    toy: { title: 'Bend the fingers', note: 'Simulation. The numbers come from this model, not from the real glove. Drag a finger to bend it, or drag the space around the hand to turn it.' },
    story: [
      { title: 'The problem', text: 'Someone who cannot speak may use signs, but the person in front of them may not know any. The glove is meant to close that gap from one side.' },
      { title: 'How it works', text: 'A flex sensor changes its electrical resistance when it bends, so each finger becomes a number. The MPU6050 adds how the whole hand is turned. A known combination plays a recording through the speaker, and a vibration motor gives the wearer feedback.' },
      { title: 'Why sound files', text: 'The recordings are played by a small module on the glove. It does not need a phone or an internet connection to speak.' },
      { title: 'My part', text: 'I led the team and worked on the code until we had a prototype. By then school and my student organisations needed the same hours. I did not want SIGNIFY to wait for a gap in my calendar, so a friend took it over and finished it. The glove works today.' },
      { title: 'What went wrong', text: 'The numbers from the finger sensors jumped around. I averaged several readings in the code to calm them, and calibrated every finger on its own, so each one has its own limits for straight and bent.' },
      { title: 'What I learned', text: 'Real sensors are messy, so clean and calibrate the numbers before you build on them. I also learned to count my hours before I start something, and to keep a project tidy enough for someone else to carry on.' },
    ],
  },
  {
    slug: 'nonton-yuk', name: 'Nonton Yuk', tryIt: 'Use the app',
    line: 'A Flutter app for finding TV series and keeping a watchlist.',
    lead: 'An app for finding a TV series, and for remembering which ones you meant to watch.',
    facts: [
      ['Kind', 'Android app, bootcamp final project'],
      ['Built with', 'Flutter, Dart, GetX, Dio'],
      ['Behind it', 'TVmaze API, Firebase Authentication, Cloud Firestore'],
      ['Tested', '12 unit tests and 9 database security tests, all passing on 6 December 2026'],
    ],
    repo: 'https://github.com/hekallskibidi/nontonyuk',
    toy: { title: 'Use the app', note: 'Rebuilt for the browser from the app’s own code. The app is in Indonesian, so this is too. Nothing you save leaves this page.' },
    story: [
      { title: 'The problem', text: 'People tell you to watch something, and a week later you have forgotten the title. Nonton Yuk (“let’s watch”) is a list for that, with a catalogue attached. It does not stream anything.' },
      { title: 'A search that does not lie', text: 'Type fast and several searches are on their way at once. If an old one arrives last, it replaces the right answer with the wrong one. The app waits 400 milliseconds, cancels the search before it, and numbers each request so a late answer is ignored.' },
      { title: 'Your list is yours', text: 'The rules sit in the database, not only in the app. Another account cannot read, change or delete your list, even with a modified app. Nine tests check this, including attempts by a guest and by another account.' },
      { title: 'What went wrong', text: 'The dialog for writing a note threw away its text field as soon as it returned a result, while it could still be on screen. The fix was to let the dialog own the field, so both now disappear together.' },
      { title: 'What is missing', text: 'It does not work offline, and there is no light theme. Both were planned. Neither is built.' },
      { title: 'What I learned', text: 'Security belongs in the database. A check that lives only in the app is gone as soon as someone changes the app.' },
    ],
  },
  {
    slug: 'this-website', name: 'This website', tryIt: 'See how it was made',
    line: 'The page you are on. It writes its own style sheet when it opens.',
    lead: 'You are looking at the project. You can also take it apart.',
    facts: [
      ['Kind', 'Portfolio'],
      ['Built with', 'Next.js, React, TypeScript, WebGL, plain CSS'],
      ['Animation libraries', 'None'],
      ['Made with help from', 'Claude Code, an AI coding tool'],
    ],
    story: [
      { title: 'The first version was wrong', text: 'It was black, with a silver 3D ribbon. It looked like every other portfolio and told no story, so I threw the design away and kept only the text.' },
      { title: 'The idea', text: 'A web page is plain text with rules on top. So this one arrives as plain text and writes its own rules in front of you. The last rule waits for your scroll: it opens the letter I of my name until it fills the screen.' },
      { title: 'Proof, not a trick', text: 'The switch at the bottom right turns off the real stylesheets and the real scripts. What stays is the same page, still readable, which is also what a screen reader or a search engine gets.' },
      { title: 'Drawn, not downloaded', text: 'The drawings on the home page are not picture files. The satin behind my name is a shader, a small program that the graphics card runs for every pixel. It starts as characters of code, turns into cloth, and shows its code again where you touch it. The chain with the four charms is made of solid shapes worked out from numbers. The bottle, the glove and every medal are lines that the browser draws again for each frame. The six letters of my name are calculated too, so they can take any width without their strokes changing.' },
      { title: 'What went wrong', text: 'With the CSS off the page is much shorter, so switching it back on dropped you in a different chapter. Now it remembers where you were before.' },
      { title: 'What the AI did', text: 'Claude Code wrote most of the code. I chose the concept, turned down the first design, decided what each project may claim, and sent back what I did not like.' },
      { title: 'What I learned', text: 'Finish one part before you start the next. An early version had every section and too many broken animations. So we went back to the first screen and got that right before moving on.' },
    ],
  },
];

// The Recruiter mode sheet.
export const summary = {
  facts: [
    ['Looking for', 'An internship (PKL) in web or app development'],
    ['Available', 'Now, in Jakarta and the cities around it'],
    ['School', 'SMKIT As-Syifa Boarding School, 2025 to 2028'],
    ['Works with', 'Next.js, React, TypeScript, Flutter, Firebase, Raspberry Pi, Arduino'],
    ['Speaks', 'Indonesian and English fluently, basic Japanese and German'],
    ['Has led', 'Robotics at school, Language Festival and Teacher Day 2026 as project manager, and eight other roles'],
    ['Has won', '14 awards, with three gold medals: OSI 2025, OSI 2026 and the GAMA Competition'],
  ] as [string, string][],
};

// A snapshot of TVmaze data from 29 December 2026 (CC BY-SA). The one-line descriptions are ours.
export type Show = { id: number; name: string; year: string; genres: string[]; rating: number; status: string; network: string; runtime: number; about: string };
export const shows: Show[] = [
  { id: 82, name: 'Game of Thrones', year: '2011', genres: ['Drama', 'Adventure', 'Fantasy'], rating: 8.9, status: 'Ended', network: 'HBO', runtime: 61, about: 'Noble families fight over one very uncomfortable chair.' },
  { id: 118, name: 'House', year: '2004', genres: ['Drama', 'Mystery', 'Medical'], rating: 8.7, status: 'Ended', network: 'FOX', runtime: 60, about: 'A rude doctor solves illnesses the way detectives solve crimes.' },
  { id: 29, name: 'Vikings', year: '2013', genres: ['Drama', 'Action', 'History'], rating: 8.6, status: 'Ended', network: 'History', runtime: 60, about: 'A farmer sails west and comes back a legend.' },
  { id: 32, name: 'Fargo', year: '2014', genres: ['Drama', 'Comedy', 'Crime'], rating: 8.6, status: 'To Be Determined', network: 'FX', runtime: 67, about: 'Polite people, a lot of snow, and one bad decision after another.' },
  { id: 61, name: 'Orphan Black', year: '2013', genres: ['Drama', 'Science-Fiction', 'Thriller'], rating: 8.6, status: 'Ended', network: 'CTV Sci-Fi Channel', runtime: 60, about: 'A woman meets someone with her exact face, and then a few more.' },
  { id: 143, name: 'Silicon Valley', year: '2014', genres: ['Comedy'], rating: 8.4, status: 'Ended', network: 'HBO', runtime: 30, about: 'Shy programmers try to run a company without ruining it.' },
  { id: 10, name: 'Grimm', year: '2011', genres: ['Drama', 'Crime', 'Supernatural'], rating: 8.4, status: 'Ended', network: 'NBC', runtime: 60, about: 'A detective finds out the fairy tales were case files.' },
  { id: 5, name: 'True Detective', year: '2014', genres: ['Drama', 'Crime', 'Thriller'], rating: 8.1, status: 'Running', network: 'HBO', runtime: 63, about: 'Each season follows a new case that will not let go.' },
  { id: 49, name: 'Brooklyn Nine-Nine', year: '2013', genres: ['Comedy', 'Action', 'Crime'], rating: 8.0, status: 'Ended', network: 'NBC', runtime: 30, about: 'A talented detective gets a captain who does not find him funny.' },
];
