// Shipped apps, each a cloth poster in the work section; opening one shows `shots`.
export type Project = {
  slug: string;
  title: string;
  kind: 'Work' | 'Personal';
  years?: string;
  role: string;
  platforms: string;
  hook: string;
  icon: string;
  url: string; // the App Store listing, or the source for a Mac app
  play?: string; // the Google Play listing, for apps also on Android
  color: string; // the case study's header
  ink: string; // text on that header
  shots: [string, string, string]; // three screens, shown when the poster is opened
  story?: boolean; // has a case study at /work/<slug>
};

export const work: Project[] = [
  {
    slug: 'svf',
    title: 'Saudi Volleyball',
    kind: 'Work',
    years: '2023 – now',
    role: 'Built it alone. Now I build the platform behind it.',
    platforms: 'iOS · Android',
    hook: 'A Flutter app I built alone in 2023. The federation adopted it, it passed 40,000 users, and now I build the whole system behind it.',
    icon: '/work/icons/svf.jpg',
    url: 'apps.apple.com/sa/app/id6460860879',
    play: 'play.google.com/store/apps/details?id=com.abdullah.ksavb',
    color: '#f3f4f1',
    ink: '#16384a',
    shots: ['/images/svf/app/2025-09-home-light.webp', '/images/svf/app/2026-07-matches.webp', '/images/svf/app/2026-07-standings.webp'],
    story: true,
  },
  {
    slug: 'oshen',
    title: 'Oshen',
    kind: 'Work',
    years: '2026',
    role: 'Redesign, payments and releases.',
    platforms: 'iOS · Android',
    hook: 'Redesigned a live car-service app, then built its payments and its release pipeline.',
    icon: '/work/icons/oshen.jpg',
    url: 'apps.apple.com/sa/app/id6755436421',
    play: 'play.google.com/store/apps/details?id=com.oshen.services.app',
    color: '#2f3b69',
    ink: '#ffffff',
    shots: ['/images/oshen/after/home.webp', '/images/oshen/features/payment.webp', '/images/oshen/after/services.webp'],
    story: true,
  },
  {
    slug: 'sbooq',
    title: 'SBOOQ',
    kind: 'Work',
    role: 'Built 1:1 from Figma, on live racing data.',
    platforms: 'Arabic · English',
    hook: 'A Saudi horse-racing app built 1:1 from Figma, in Arabic and English, on live racing data.',
    icon: '/work/icons/sbooq.jpg',
    url: 'apps.apple.com/sa/app/id6825794021',
    play: 'play.google.com/store/apps/details?id=com.sbooq.app',
    color: '#0d3b2a',
    ink: '#d9b56b',
    shots: ['/images/sbooq/screens/home.webp', '/images/sbooq/screens/race.webp', '/images/sbooq/screens/horse-ar.webp'],
    story: true,
  },
  {
    slug: 'manasek',
    title: 'Manasek',
    kind: 'Work',
    years: '2025',
    role: 'Built it solo, then led it as product manager.',
    platforms: 'iOS · Android',
    hook: 'A step-by-step Hajj and Umrah companion. I built it solo, then led it as product manager.',
    icon: '/work/icons/manasek.jpg',
    url: 'apps.apple.com/sa/app/id6746076047',
    play: 'play.google.com/store/apps/details?id=com.manasek.hamlah',
    color: '#21836c',
    ink: '#ffffff',
    shots: ['/images/manasek/home.webp', '/images/manasek/paths-umrah.webp', '/images/manasek/group-progress-ar.webp'],
    story: true,
  },
  {
    slug: 'pulse',
    title: 'Pulse',
    kind: 'Personal',
    role: 'My Claude limits and my Mac’s load, in one menu bar item.',
    platforms: 'macOS',
    hook: 'A macOS menu bar app for my Claude limits and my Mac’s load, in one item with no numbers.',
    icon: '/work/icons/pulse.png',
    url: 'github.com/AbdullahAlabbas/pulse',
    color: '#b4513f',
    ink: '#f6ead8',
    shots: ['/images/pulse/panel-claude-light.png', '/images/pulse/panel-mac-dark.png', '/images/pulse/panel-claude-dark.png'],
    story: true,
  },
  {
    slug: 'monee',
    title: 'Monee',
    kind: 'Personal',
    role: 'Built to learn Lottie, widgets and 13 languages.',
    platforms: 'iOS',
    hook: 'A budget app I built to learn Lottie, 13 languages and widgets. Its top market is Germany.',
    icon: '/work/icons/monee.jpg',
    url: 'apps.apple.com/sa/app/id6747922748',
    color: '#efede6',
    ink: '#141414',
    shots: ['/images/monee/home.webp', '/images/monee/widget-large.webp', '/images/monee/add.webp'],
    story: true,
  },
  {
    slug: 'roomie',
    title: 'Roomie',
    kind: 'Personal',
    role: 'GPA, what-ifs and a class schedule, in SwiftUI.',
    platforms: 'iOS',
    hook: 'GPA with what-if projections, a class schedule and countdowns, in SwiftUI.',
    icon: '/work/icons/roomie.jpg',
    url: 'apps.apple.com/sa/app/id6756783734',
    color: '#e3e7ec',
    ink: '#141414',
    shots: ['/images/roomie/gpa.webp', '/images/roomie/schedule.webp', '/images/roomie/countdowns.webp'],
    story: true,
  },
];

// Built, but not apps with an icon to hang.
export const alsoBuilt = [
  { title: 'Smart Quality Control', note: 'senior project: dual-camera YOLOv8 inspection for sheet metal' },
  { title: 'POSitiveFlow', note: '2nd place: a point of sale that reads handwritten orders' },
];

// Everything so far, oldest first, drawn as a row of dots: one per month.
// `from` and `to` are [year, month]; no `to` means it's still going.
// `logo` is a black-on-transparent shape tinted in the row's `dot` colour;
// `colors` instead cycles the dots through a brand's colours, with `logo` shown as is.
export type Stint = {
  org: string;
  what: string; // what kind of place it was for me
  role: string;
  from: [number, number];
  to?: [number, number];
  logo: string;
  dot: string;
  colors?: string[];
};

export const stints: Stint[] = [
  { org: 'KFUPM', what: 'University', role: 'B.S. Software Engineering', from: [2021, 8], to: [2026, 5], logo: '/jobs/kfupm.png', dot: '#2a9aa6' },
  { org: 'GDSC KFUPM', what: 'Student club', role: 'Operations', from: [2023, 8], to: [2024, 4], logo: '/jobs/gdsc-color.png', dot: '#4285f4', colors: ['#4285f4', '#ea4335', '#fbbc04', '#34a853'] },
  { org: 'Virtual Dimension', what: 'Summer training', role: 'Software engineer, then PM', from: [2025, 6], to: [2025, 8], logo: '/jobs/manasek.png', dot: '#3fb08f' },
  { org: 'Oshen', what: 'Part-time, remote', role: 'Full-stack, then DevOps', from: [2026, 1], to: [2026, 4], logo: '/jobs/oshen.png', dot: '#7b8ce0' },
  { org: 'Saudi Volleyball Federation', what: 'Part-time, remote', role: 'Product Engineer', from: [2026, 6], logo: '/jobs/svf.png', dot: '#caa45e' },
];
