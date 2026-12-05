const app = (name: string) => `/images/svf/app/${name}.webp`;
const dash = (name: string) => `/images/svf/dash/${name}.webp`;

export type AppEra = {
  date: string;
  title: string;
  notes: readonly string[];
  shots: readonly { src: string; alt: string }[];
};

/** The original Flutter app, one entry per visual era, oldest first. */
export const svfEras: readonly AppEra[] = [
  {
    date: 'Jul 2023',
    title: 'The first sketch',
    notes: ['News, matches and leagues behind a curved tab bar', 'Hard-coded content while the layout settled'],
    shots: [
      { src: app('2023-07-news'), alt: 'News list with placeholder headlines' },
      { src: app('2023-07-matches'), alt: 'Upcoming matches with club logos' },
      { src: app('2023-07-standings'), alt: 'League standings table' },
    ],
  },
  {
    date: 'Aug 2023',
    title: 'Live data',
    notes: ['Everything moved to Firestore', 'Photo news grid, a home feed, league cards with the top three'],
    shots: [
      { src: app('2023-08-news'), alt: 'News grid with photos' },
      { src: app('2023-08-home'), alt: 'Home with latest news and previous matches' },
      { src: app('2023-08-leagues'), alt: 'League cards with the top three teams' },
    ],
  },
  {
    date: 'Nov 2023',
    title: 'A calmer theme',
    notes: ['Grey palette and a labelled tab bar', 'Each league got its own matches and standings tabs'],
    shots: [
      { src: app('2023-11-home'), alt: 'Home in the grey theme' },
      { src: app('2023-11-news'), alt: 'News grid' },
      { src: app('2023-11-leagues'), alt: 'Leagues tab' },
    ],
  },
  {
    date: 'Mar 2024',
    title: 'Fewer taps',
    notes: ['Two tabs instead of three', 'A floating league switcher and mini standings on home'],
    shots: [
      { src: app('2024-03-home'), alt: 'Home with the floating league button' },
      { src: app('2024-03-standings'), alt: 'Mini standings on home' },
      { src: app('2024-03-picker'), alt: 'League picker' },
    ],
  },
  {
    date: 'Jun 2024',
    title: 'League chips',
    notes: ['Leagues became a row of chips at the top', '“All matches” and “all teams” shortcuts per section'],
    shots: [
      { src: app('2024-06-home'), alt: 'Home with league chips' },
      { src: app('2024-06-standings'), alt: 'Full standings' },
      { src: app('2024-06-matches'), alt: 'League matches' },
    ],
  },
  {
    date: 'Oct 2024',
    title: 'English and history',
    notes: ['Riverpod rewrite, English alongside Arabic', 'A champions record back to 1978, deep links and sharing'],
    shots: [
      { src: app('2024-10-home'), alt: 'Home without a tab bar' },
      { src: app('2024-10-history'), alt: 'Champions golden record' },
      { src: app('2024-10-english'), alt: 'Home in English' },
    ],
  },
  {
    date: 'Mar 2025',
    title: 'Polish',
    notes: ['Language choice on first launch', 'Card-style standings and full-bleed news articles'],
    shots: [
      { src: app('2025-03-language'), alt: 'Choose the app language' },
      { src: app('2025-03-standings'), alt: 'Card-style standings with medals' },
      { src: app('2025-03-news'), alt: 'Full-bleed news article' },
    ],
  },
  {
    date: 'Sep 2025',
    title: 'Light, dark and yours',
    notes: ['Light and dark themes, an onboarding flow', 'Push notifications per league and per favourite team'],
    shots: [
      { src: app('2025-09-onboarding'), alt: 'Onboarding: pick a theme' },
      { src: app('2025-09-home-light'), alt: 'Home in light mode' },
      { src: app('2025-09-teams'), alt: 'Pick favourite teams for notifications' },
    ],
  },
  {
    date: 'May 2026',
    title: 'Details',
    notes: ['Filter matches by several teams at once', 'Skeleton loading, haptics, dimmed losing logos'],
    shots: [
      { src: app('2026-05-home'), alt: 'Home in dark mode' },
      { src: app('2026-05-filter'), alt: 'Filter matches by team' },
      { src: app('2025-09-home-dark'), alt: 'Home, dark mode' },
    ],
  },
  {
    date: 'Jul 2026',
    title: 'Off Firebase',
    notes: ['Same screens, new insides: BLoC and a typed REST client', 'Reads the federation platform’s public API'],
    shots: [
      { src: app('2026-07-matches'), alt: 'Matches grouped by round' },
      { src: app('2026-07-standings'), alt: 'Standings from the platform API' },
    ],
  },
];

export const svfDash = [
  { src: dash('login'), alt: 'Admin sign-in' },
  { src: dash('dashboard'), alt: 'Admin dashboard tiles' },
  { src: dash('editmatches'), alt: 'Edit matches by round' },
  { src: dash('editnews'), alt: 'Bilingual news editor' },
  { src: dash('notify'), alt: 'Send a push notification' },
] as const;

/** What ran on Google Cloud, read from the Terraform in svf-fms. */
export const gcpArchitecture = {
  clients: [
    { name: 'Referee app', detail: 'Expo · App Store & Play', icons: ['expo'] },
    { name: 'Fan app', detail: 'Expo · App Store & Play', icons: ['expo'] },
    { name: 'Referee portal', detail: 'React SPA', icons: ['react'] },
    { name: 'Tournament portal', detail: 'React SPA', icons: ['react'] },
  ],
  run: [
    { name: 'svf-api', detail: 'NestJS container · scales to zero', icons: ['gcp', 'nest'] },
    { name: 'svf-web', detail: 'nginx static · scales to zero', icons: ['gcp', 'nginx'] },
    { name: 'svf-tournament-web', detail: 'nginx static · scales to zero', icons: ['gcp', 'nginx'] },
  ],
  data: [
    { name: 'Cloud SQL', detail: 'PostgreSQL 16 · backups + point-in-time recovery', icons: ['gcp', 'postgres'] },
    { name: 'Cloud Storage', detail: 'Private uploads bucket · files stream through the API', icons: ['gcs'] },
    { name: 'Secret Manager', detail: 'Database URL, JWT secret, Expo token', icons: ['secret'] },
  ],
  external: [
    { name: 'ZeptoMail', detail: 'Sign-in codes by email', icons: ['zoho'] },
    { name: 'Expo Push', detail: 'Notifications to both apps', icons: ['expo'] },
  ],
} as const;

/** How long the federation's routine jobs took at each stage, as I timed them. */
export const svfTimeSavings = [
  {
    task: 'Put a league’s fixtures in the app',
    steps: [
      { when: 'By hand, 2023', value: '3–5 days', seconds: 4 * 24 * 3600, note: 'Every match typed into the database, one by one' },
      { when: 'With Dash', value: '~1 hour', seconds: 3600 },
      { when: 'Tournament portal', value: '~30 seconds', seconds: 30, note: 'For every league at once' },
    ],
  },
  {
    task: 'Record a match result',
    steps: [
      { when: 'By hand, 2023', value: '~5 minutes', seconds: 300, note: 'The match typed again into the results, then its sets' },
      { when: 'With Dash', value: '~30 seconds', seconds: 30 },
      { when: 'Tournament portal', value: 'Referees enter it', seconds: 0, note: 'From the match itself; staff can still score point by point' },
    ],
  },
] as const;

/** The GitLab pipeline as it ran against Google Cloud (46 jobs), read from .gitlab-ci.yml. */
export const svfPipeline = {
  stats: [
    { value: '46', label: 'pipeline jobs' },
    { value: '98', label: 'test files' },
    { value: '5', label: 'apps, each gated on its own' },
    { value: '1-click', label: 'rollback per service' },
  ],
  gates: ['typecheck', 'lint', 'test', 'build', 'schema drift', 'expo doctor', 'bundle export', 'store release'],
  apps: [
    { name: 'api', icon: 'nest', gates: ['typecheck', 'lint', 'test', 'build', 'schema drift'] },
    { name: 'referee-web', icon: 'react', gates: ['typecheck', 'lint', 'test', 'build'] },
    { name: 'tournament-web', icon: 'react', gates: ['typecheck', 'lint', 'test', 'build'] },
    { name: 'referee-app', icon: 'expo', gates: ['typecheck', 'lint', 'test', 'expo doctor', 'bundle export', 'store release'] },
    { name: 'fan-app', icon: 'expo', gates: ['typecheck', 'lint', 'test', 'expo doctor', 'bundle export', 'store release'] },
    { name: 'packages/*', icon: 'pnpm', gates: ['typecheck', 'lint', 'test'] },
  ],
  lanes: [
    {
      trigger: 'Every push & merge request',
      icon: 'gitlab',
      steps: [
        { name: 'Quality gates', detail: 'Only for the apps the commit touched' },
        { name: 'Secret scan', detail: 'gitleaks on the working tree' },
        { name: 'Dependency audit', detail: 'When a lockfile changes; high/critical blocks the merge' },
      ],
    },
    {
      trigger: 'Merge to main',
      icon: 'gcp',
      steps: [
        { name: 'Build image', detail: 'Cloud Build → Artifact Registry, tagged by commit' },
        { name: 'Migrate', detail: 'Cloud Run job, before traffic moves' },
        { name: 'Staging', detail: 'Roll out, then smoke-check that it answers' },
        { name: 'Production', detail: 'Manual button; promotes the same image, no rebuild' },
        { name: 'Rollback', detail: 'Manual button; traffic back to the last revision' },
      ],
    },
    {
      trigger: 'Tag referee-v* / fan-v*',
      icon: 'expo',
      steps: [
        { name: 'Bundle gate', detail: 'expo export must succeed' },
        { name: 'EAS Build', detail: 'Signed with credentials held on EAS' },
        { name: 'Submit', detail: 'App Store Connect & Google Play' },
      ],
    },
    {
      trigger: 'Nightly',
      icon: 'job',
      steps: [
        { name: 'History secret scan', detail: 'Full git history: a deleted secret is still a leaked one' },
        { name: 'Audit', detail: 'Catches advisories published against untouched code' },
      ],
    },
  ],
  decisions: [
    'Path-scoped jobs: editing the fan app never runs the API’s tests, so a small fix gets a fast pipeline.',
    'Keyless deploys: CI trades its GitLab identity token for a short-lived Google credential, so there is no service-account key to leak.',
    'Migrations run as a Cloud Run job inside Google Cloud before the new revision takes traffic; the database accepts no outside connections, and a failed migration fails the deploy instead of shipping a crashing container.',
    'Production gets the exact image staging tested, promoted rather than rebuilt, and each service rolls out one deploy at a time.',
    'Smoke checks retry, because a service that scales to zero cold-starts on its first request.',
    'Each app releases on its own tag prefix, so shipping the referee app never ships the fan app.',
  ],
} as const;

/** The NestJS API, read from apps/api: its size, one match result traced through it, and the calls behind it. */
export const svfApi = {
  stats: [
    { value: '41', label: 'modules' },
    { value: '259', label: 'routes' },
    { value: '12', label: 'public, read-only routes' },
    { value: '342', label: 'API tests' },
  ],
  // The approval states a match moves through, as the database names them.
  states: ['pending', 'scorer_submitted', 'subcommittee_approved', 'main_confirmed'],
  // One match result, from the scorer's phone to the fan app. `state` indexes `states`.
  steps: [
    {
      id: 'close',
      title: 'The scorer closes the match',
      who: 'Scorer',
      app: 'Referee app',
      state: 1,
      score: { working: true, published: false, locked: false },
      checks: [
        'The caller is this match’s scorer, not just any referee on the crew',
        'A result is recorded and the scanned scoresheet is attached',
        'Every crew slot the competition requires is filled and accepted',
        'The coach’s report is in, when a coach was assigned',
        'A scorer the federation flew in has confirmed they arrived',
      ],
      writes: [
        'The result goes into an append-only review trail, exactly as the scorer sent it',
        'Each crew member’s fee is frozen at match-day rates',
        'Approved trips are marked as arrived, except for anyone the coach marked absent',
      ],
      tells: ['The regional committee whose territory the hall is in', 'The main committee'],
      refuses: ['NOT_SCORER', 'SCORESHEET_MISSING', 'CREW_INCOMPLETE', 'ARRIVAL_NOT_CONFIRMED'],
      note: 'Closing does not publish anything. The score is still only the working score.',
    },
    {
      id: 'regional',
      title: 'The regional committee approves',
      who: 'Regional committee',
      app: 'Referee portal',
      state: 2,
      score: { working: true, published: false, locked: false },
      checks: [
        'The match is waiting on this desk, not an earlier or later one',
        'The account holds the regional review permission; the main committee’s does not count here',
        'The hall is inside this committee’s own territory',
      ],
      writes: ['The approval, who gave it and their note, appended to the trail'],
      tells: ['The main committee, whose queue it just joined'],
      refuses: ['REVIEW_STAGE_MISMATCH', 'REVIEW_STEP_FORBIDDEN', 'MATCH_OUT_OF_ZONE'],
      note: 'The crew hear nothing here. A notification for someone else’s paperwork is one they learn to ignore.',
    },
    {
      id: 'main',
      title: 'The main committee confirms',
      who: 'Main committee',
      app: 'Referee portal',
      state: 3,
      score: { working: true, published: true, locked: true },
      checks: ['The regional committee has already approved', 'The account holds the final-confirmation permission'],
      writes: [
        'The score and every set are copied into the published columns',
        'The match locks, so nobody can edit a result the public is reading',
      ],
      tells: ['The crew: it is final and settles their pay', 'The regional committee that sent it up'],
      refuses: ['REVIEW_STAGE_MISMATCH', 'REVIEW_STEP_FORBIDDEN'],
      note: 'The only way back from here is the main committee rejecting it, which unlocks the match.',
    },
    {
      id: 'published',
      title: 'Everything else catches up',
      who: 'Everyone',
      app: 'Fan app · portals',
      state: 3,
      score: { working: true, published: true, locked: true },
      checks: [],
      writes: [],
      tells: [],
      refuses: [],
      note: 'Each of these runs after the confirm and never fails it: a bracket that can’t advance yet, or a phone that can’t be reached, doesn’t undo the result.',
    },
  ],
  effects: [
    { name: 'Fans and standings', detail: 'The fan app and every league table read only the published score.' },
    { name: 'Bracket', detail: 'Empty slots like “winner of match 3” or “1st of group A” fill in. A slot already holding a team is never overwritten.' },
    { name: 'Pay', detail: 'The fee frozen at close becomes payable, on the referee’s earnings and the finance board.' },
    { name: 'Notifications', detail: 'In-app and push, in Arabic and English, to the people the step concerns.' },
  ],
  rejections: [
    {
      by: 'Regional committee rejects',
      result: 'The match goes back to the crew: it is un-closed, the coach’s report reopens, and the crew are told why.',
    },
    {
      by: 'Main committee rejects',
      result: 'It goes back to the regional desk and the match unlocks. Fans keep seeing the last confirmed score until a new confirm replaces it, rather than watching it vanish mid-correction.',
    },
  ],
  decisions: [
    'The rules are plain functions: the fee calculator, the bracket resolver and score validation import nothing from NestJS or the database, so they are tested on their own. Pay is frozen when the match closes, so correcting a rate later never rewrites pay already settled.',
    'The stage picks the permission, not the route: the main committee’s permission used to satisfy the regional route too, so a match could skip its regional review. The service now checks which desk the match is on before it checks who is asking.',
    'Load-tested, then fixed: k6 found the referee picker issuing about 800 queries per request. It now issues eight however many referees there are, and a test holds the count the same for 2 and 60. List routes are capped, filtered columns indexed, responses compressed.',
    'Scheduled jobs run once: with several instances, each reminder fired once per instance, and four identical notifications reached one referee. A Postgres advisory lock lets one instance take each tick.',
  ],
} as const;

const ref = (name: string) => `/images/svf/referee-app/${name}.webp`;

/** The referee app (Expo), one row per job it does for a referee. */
export const refereeAppFeatures = [
  {
    title: 'Today first',
    summary:
      'Home leads with what needs doing now: confirm arrival at tonight’s venue, then upcoming matches, then new appointments waiting for an answer.',
    points: [
      'Arrival check-in appears only for a match within 12 hours whose travel is booked',
      'Every card shows the competition, round, hall and the referee’s role on the crew',
    ],
    shots: [
      { src: ref('home-v2'), alt: 'Home with the arrival check-in and upcoming matches' },
      { src: ref('pending'), alt: 'New appointments with the 24-hour answer clock' },
    ],
  },
  {
    title: 'Appointments with a clock',
    summary:
      'The committee’s appointment reaches the app only once the head approves it. The referee has 24 hours to accept or decline; silence reopens the slot on the committee’s coverage board.',
    points: [
      'The full crew, who drafted the appointment and who approved it',
      'Declining asks for a reason, so the committee can plan around it',
    ],
    shots: [
      { src: ref('match-today-v2'), alt: 'Match detail with venue, time and the crew' },
      { src: ref('upcoming'), alt: 'Upcoming matches' },
    ],
  },
  {
    title: 'Closing the match',
    summary:
      'The scorer enters each set (a set only saves if it is a valid win by two), attaches the scoresheet photo, files the observer report and closes the match into the committee’s review chain.',
    points: [
      'Scorer submitted → sub-committee → main committee, visible at every step',
      'Field-critical writes queue offline and replay when the connection returns',
    ],
    shots: [
      { src: ref('match-result'), alt: 'Match result with set-by-set scores' },
      { src: ref('awaiting'), alt: 'Results moving through the approval chain' },
    ],
  },
  {
    title: 'What I’m owed',
    summary:
      'Earnings month by month, per match, computed by the server from the federation’s fee schedule: a rate per role, a higher one when the venue is outside the referee’s committee, frozen when the match closes so a later rate change never rewrites it.',
    points: ['Paid or awaiting transfer, per match', 'An absence counts as zero, automatically'],
    shots: [
      { src: ref('earnings'), alt: 'Earnings by month with payment status' },
      { src: ref('requests'), alt: 'Travel, absence letters and availability requests' },
    ],
  },
  {
    title: 'Paperwork, gone',
    summary:
      'Travel requests for away matches, absence letters for the referee’s employer, and the dates they can’t officiate, all as requests the committee answers in its portal.',
    points: ['A digital referee card, with Apple Wallet next', 'Certificates, kit sizes and bank details on file'],
    shots: [
      { src: ref('availability'), alt: 'Availability calendar' },
      // second in the pair is drawn in front
      { src: ref('id-card'), alt: 'Digital referee ID card' },
    ],
  },
] as const;

export const refereeAppModes = {
  dark: [
    { src: ref('dark-home-v2'), alt: 'Home in dark mode' },
    { src: ref('dark-match'), alt: 'Match result in dark mode' },
    { src: ref('dark-id-card'), alt: 'ID card in dark mode' },
  ],
  english: [
    { src: ref('en-home-v2'), alt: 'Home in English' },
    { src: ref('en-match'), alt: 'Match detail in English' },
    { src: ref('en-id-card'), alt: 'ID card in English' },
  ],
} as const;

const fan = (name: string) => `/images/svf/fan-app/${name}.webp`;

/** The fan app, rebuilt in Expo on the platform's public API. */
export const fanAppFeatures = [
  {
    title: 'Every league, live from the source',
    summary:
      'The original Flutter app, rebuilt in React Native on the same stack as the referee app. Fixtures and results come straight from the platform, so a score is public the moment the committee confirms it.',
    points: [
      'News up top, then upcoming matches, the latest results and the table for the chosen league',
      'Read-only public API: no account, and never a referee’s personal data',
    ],
    shots: [
      { src: fan('home'), alt: 'Home with the news header and upcoming matches' },
      { src: fan('home-2'), alt: 'Results and standings on home' },
    ],
  },
  {
    title: 'Results set by set',
    summary:
      'Each league has its own hub: upcoming fixtures by round, previous results with every set, the table, and the playoff bracket once the regular season ends.',
    points: ['Filter fixtures by team', 'Group tables and knockout brackets get their own layouts'],
    shots: [
      { src: fan('matches-prev'), alt: 'Previous results with set scores' },
      { src: fan('standings'), alt: 'Full standings with the playoff line' },
    ],
  },
  {
    title: 'Fifty years of champions',
    summary:
      'The champions record goes back to 1978: every league, cup and elite title, who won it and who came second.',
    points: ['Title counts per club', 'News articles with full photo galleries'],
    shots: [
      { src: fan('competition'), alt: 'Premier League champions by season' },
      { src: fan('news-detail'), alt: 'A news article' },
    ],
  },
] as const;

export const fanAppModes = {
  dark: [
    { src: fan('dark-home'), alt: 'Home in dark mode' },
    { src: fan('dark-home-2'), alt: 'Results and standings in dark mode' },
    { src: fan('dark-standings'), alt: 'Standings in dark mode' },
  ],
  english: [
    { src: fan('en-home'), alt: 'Home in English' },
    { src: fan('en-home-2'), alt: 'Results and standings in English' },
    { src: fan('en-matches'), alt: 'Previous results in English' },
  ],
} as const;

const web = (name: string) => `/images/svf/portal/${name}.webp`;
const shot = (name: string, h: number) => ({ src: web(name), h });

/** The referee committee portal: the MVP against today, then a full tour. */
export const refereeWeb = {
  shot: { width: 1600, height: 1000 },
  compare: [
    { label: 'Dashboard', before: web('mvp/dashboard'), after: web('cmp-dashboard'), h: 2430 },
    { label: 'Match crew', before: web('mvp/match-detail'), after: web('cmp-match-detail'), h: 1637 },
    { label: 'Travel', before: web('mvp/travel'), after: web('cmp-travel'), h: 1237 },
    { label: 'Payments', before: web('mvp/payments'), after: web('cmp-payments'), h: 2270 },
  ],
  tour: [
    {
      label: 'Dashboard',
      title: 'بوابة تعيين الحكام — لوحة التحكم',
      caption:
        'The season at a glance: matches, accepted and pending appointments, coverage per competition, weekly load, registered unavailability, referees by committee on a live map, each referee’s workload, and the roster by grade and gender.',
      light: shot('dashboard', 2430),
      dark: shot('dark/dashboard', 2430),
    },
    {
      label: 'Matches',
      title: 'بوابة تعيين الحكام — المباريات',
      caption:
        'Every fixture with its crew coverage: unassigned, pending or complete, filterable by competition, group, team, hall and date. Drafts collect in a cart and go to the committee head as one batch.',
      light: shot('matches', 3392),
      dark: shot('dark/matches', 3392),
    },
    {
      label: 'Crew',
      title: 'بوابة تعيين الحكام — طاقم المباراة',
      caption:
        'A match’s crew, slot by slot: who drafted it, who approved it and how long the referee has left to answer. Suggested referees come with their grade and their clashes flagged.',
      light: shot('match-detail', 1637),
      dark: shot('dark/match-detail', 1637),
    },
    {
      label: 'Approvals',
      title: 'بوابة تعيين الحكام — موافقات التكليف',
      caption:
        'Rounds waiting for the head of the committee, one batch per league. The head approves a round in one go or rejects single appointments; nothing reaches a referee before this.',
      light: shot('approvals', 1000),
    },
    {
      label: 'Coverage',
      title: 'بوابة تعيين الحكام — تغطية الشواغر',
      caption:
        'Slots that reopened because a referee declined, withdrew or let the 24 hours run out, with their reason, ready to reassign.',
      light: shot('coverage', 1000),
    },
    {
      label: 'Results review',
      title: 'بوابة تعيين الحكام — مراجعة النتائج',
      caption:
        'The scorer’s result next to the scanned scoresheet. The regional committee approves first, then the main committee; a rejection keeps its reason in an append-only trail.',
      light: shot('review', 1533),
      dark: shot('dark/review', 1533),
    },
    {
      label: 'Travel',
      title: 'بوابة تعيين الحكام — السفر',
      caption:
        'Flights and hotels for away matches: requested by the referee, booked and approved here with the tickets attached, then confirmed on arrival.',
      light: shot('travel', 1062),
      dark: shot('dark/travel', 1062),
    },
    {
      label: 'Absence letters',
      title: 'بوابة تعيين الحكام — إذن تغيّب',
      caption:
        'Letters to a referee’s employer covering match days, requested in the app and issued as a PDF once approved.',
      light: shot('excuse', 1187),
    },
    {
      label: 'Unavailability',
      title: 'بوابة تعيين الحكام — الغيابات',
      caption:
        'Dates referees have blocked out, so nobody is appointed to a match they can’t make.',
      light: shot('availability', 1000),
    },
    {
      label: 'Referees',
      title: 'بوابة تعيين الحكام — الحكام',
      caption:
        'The directory, scoped to the viewer’s region, with grade, committee and contact details.',
      light: shot('referees', 1071),
      dark: shot('dark/referees', 1071),
    },
    {
      label: 'Referee',
      title: 'بوابة تعيين الحكام — ملف الحكم',
      caption:
        'One referee’s season: matches, how many are settled, their performance and their profile.',
      light: shot('referee-detail', 1310),
    },
    {
      label: 'New referees',
      title: 'بوابة تعيين الحكام — مراجعة البيانات',
      caption:
        'New sign-ups and profile edits wait here with their documents until the committee approves them.',
      light: shot('referee-review', 2020),
    },
    {
      label: 'Payments',
      title: 'بوابة تعيين الحكام — المدفوعات',
      caption:
        'Fees computed by the server from the federation’s regulation, grouped by month and referee, exported to Excel and marked paid by finance.',
      light: shot('payments', 2270),
      dark: shot('dark/payments', 2270),
    },
    {
      label: 'Promotions',
      title: 'بوابة تعيين الحكام — ترقيات الحكام',
      caption:
        'Who has served long enough at their grade to be put forward for the next one.',
      light: shot('promotions', 1058),
    },
    {
      label: 'Users',
      title: 'بوابة تعيين الحكام — المستخدمون',
      caption:
        'Committee accounts with their roles and the regions they cover.',
      light: shot('users', 1000),
    },
  ],
} as const;

/** Committee roles against what they can do, from roles-permissions.constants.ts. */
export const roleMatrix = {
  columns: [
    { key: 'read', label: 'See referees & matches' },
    { key: 'assign', label: 'Appoint crews' },
    { key: 'submit', label: 'Submit a batch' },
    { key: 'approve', label: 'Approve appointments' },
    { key: 'review', label: 'Confirm results' },
    { key: 'affairs', label: 'Travel & absences' },
    { key: 'pay', label: 'Settle payments' },
    { key: 'admin', label: 'Users & roles' },
  ],
  // full = can act · region = own region only · view = sees it, can't act
  rows: [
    { role: 'Full access', ar: 'كامل الصلاحيات', cells: { read: 'full', assign: 'full', submit: 'full', approve: 'full', review: 'full', affairs: 'full', pay: 'full', admin: 'full' } },
    { role: 'Main committee rapporteur', ar: 'مقرر اللجنة الرئيسية', cells: { read: 'full', assign: 'full', submit: 'full', review: 'view' } },
    { role: 'Main committee member', ar: 'عضو اللجنة الرئيسية', cells: { read: 'full', assign: 'view', review: 'view' } },
    { role: '+ Reviewer add-on', ar: 'إضافة المراجع', cells: { review: 'full' } },
    { role: 'Sub-committee rapporteur', ar: 'مقرر اللجنة الفرعية', cells: { read: 'region', assign: 'region', submit: 'region', review: 'view', affairs: 'full' } },
    { role: 'Sub-committee leader', ar: 'رئيس اللجنة الفرعية', cells: { read: 'region', assign: 'view', review: 'region' } },
    { role: 'Sub-committee member', ar: 'عضو اللجنة الفرعية', cells: { read: 'region', assign: 'view', review: 'view' } },
    { role: 'Referee affairs officer', ar: 'مسؤول شؤون الحكام', cells: { read: 'full', review: 'view', affairs: 'full', pay: 'view' } },
    { role: 'Finance officer', ar: 'المالية', cells: { pay: 'full' } },
  ],
} as const;

/** From docs/security (the July 2026 audit) and the code it changed. */
export const svfSecurity = {
  stats: [
    { value: '24', label: 'findings logged and worked through' },
    { value: '31', label: 'permissions' },
    { value: '14', label: 'roles' },
    { value: '4', label: 'apps audited' },
  ],
  layers: [
    {
      title: 'Deny by default',
      body: 'The API refuses to start if any route that changes data has no permission attached. A forgotten guard is a failed deploy, not a hole in production.',
    },
    {
      title: 'Scoped on the server',
      body: 'A regional committee’s zones ride in the signed token and the API filters referees, matches and statistics by them. Hidden buttons only mirror what the server already refuses.',
    },
    {
      title: 'Yours, not anyone’s',
      body: 'A referee can only answer their own appointment, score a match they are the scorer on, and read or file their own requests: the subject comes from the token, never from the request.',
    },
    {
      title: 'Personal data stays in',
      body: 'Public endpoints return names and roles only. IDs, IBANs and medical files are refused by the public file route, and uploads are checked by their bytes, not the type they claim.',
    },
    {
      title: 'Sign-in that resists guessing',
      body: 'Email codes with one live code per person, rate limits on requesting and verifying, security headers, and tokens kept in the phone’s keychain rather than plain storage.',
    },
    {
      title: 'A trail for every decision',
      body: 'Account and role changes, sign-ins and crew changes are written to an audit log with who and when, and a rejected result keeps its reason in an append-only history.',
    },
  ],
} as const;

const tour = (name: string) => `/images/svf/tournament/${name}.webp`;

/** The tournament portal, where the platform started. */
export const tournamentWeb = [
  {
    label: 'Dashboard',
    title: 'إدارة مسابقات الكرة الطائرة — لوحة التحكم',
    caption: 'Today’s matches, how far each competition has got, matches by region on the map, and the standings.',
    light: { src: tour('dashboard-fit'), h: 1178 },
    dark: { src: tour('dark/dashboard-fit'), h: 1178 },
  },
  {
    label: 'Tournaments',
    title: 'إدارة مسابقات الكرة الطائرة — البطولات',
    caption: 'Every competition the federation runs this season, each with its own format: league, groups, two-stage groups, knockout or beach tour.',
    light: { src: tour('tournaments'), h: 1224 },
  },
  {
    label: 'Overview',
    title: 'إدارة مسابقات الكرة الطائرة — نظرة عامة',
    caption: 'One competition’s setup: its format, stages and the tiebreak rules standings are ranked by.',
    light: { src: tour('overview'), h: 1224 },
    dark: { src: tour('dark/overview'), h: 1224 },
  },
  {
    label: 'Groups',
    title: 'إدارة مسابقات الكرة الطائرة — المجموعات والترتيب',
    caption: 'Live group tables for the Juniors Premier League, updated the moment a result is saved, with the places that go through to the next stage marked.',
    light: { src: tour('groups'), h: 1000 },
    dark: { src: tour('dark/groups'), h: 1000 },
  },
  {
    label: 'Bracket',
    title: 'إدارة مسابقات الكرة الطائرة — مسار البطولة',
    caption: 'The Elite Cup knockout: winners move into the next round on their own once a result is published, down to the final and the third-place match.',
    light: { src: tour('bracket'), h: 1000 },
    dark: { src: tour('dark/bracket'), h: 1000 },
  },
  {
    label: 'Schedule',
    title: 'إدارة مسابقات الكرة الطائرة — الجدول',
    caption: 'The full fixture list by round and date, with knockout slots that fill themselves in as results are confirmed.',
    light: { src: tour('schedule'), h: 3556 },
  },
  {
    label: 'Matches',
    title: 'إدارة مسابقات الكرة الطائرة — المباريات',
    caption: 'Every match across competitions, filterable, with results and set scores.',
    light: { src: tour('matches'), h: 2626 },
  },
  {
    label: 'Match',
    title: 'إدارة مسابقات الكرة الطائرة — المباراة',
    caption: 'Scoring a match set by set, or point by point when needed, with the referees’ scanned scoresheet alongside.',
    light: { src: tour('match-detail'), h: 2643 },
    dark: { src: tour('dark/match-detail'), h: 2643 },
  },
  {
    label: 'Competitions',
    title: 'إدارة مسابقات الكرة الطائرة — المسابقات',
    caption: 'Competitions and their seasons, each with its format and the teams taking part.',
    light: { src: tour('competitions'), h: 1677 },
  },
  {
    label: 'Clubs',
    title: 'إدارة مسابقات الكرة الطائرة — الأندية',
    caption: 'The club registry with badges and home cities.',
    light: { src: tour('clubs'), h: 3238 },
  },
  {
    label: 'Halls',
    title: 'إدارة مسابقات الكرة الطائرة — الصالات',
    caption: 'Venues with their location on the map, grouped by region.',
    light: { src: tour('halls'), h: 3556 },
  },
  {
    label: 'News',
    title: 'إدارة مسابقات الكرة الطائرة — الأخبار',
    caption: 'Articles published to the fan app’s News tab.',
    light: { src: tour('news'), h: 1000 },
    dark: { src: tour('dark/news'), h: 1000 },
  },
  {
    label: 'Users',
    title: 'إدارة مسابقات الكرة الطائرة — المستخدمون',
    caption: 'The tournament office’s accounts and roles.',
    light: { src: tour('users-fit'), h: 1000 },
  },
] as const;
