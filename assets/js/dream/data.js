// Copy and facts for the dream world on the homepage. Each dream belongs to a case study (slug).
// Facts come from src/build/data/projects.mjs, plus commit dates and branches read from the public
// repositories on Dec 24, 2026.
// Weekly commits, all branches, week 0 = Sep 1, 2025.
export const WEEK0 = '2025-09-01';
export const WEEKS = {
  own: [0,1,0,0,1,0,0,0,0,0,1,107,0,0,0,53,17,0,0,0,0,1,0,4,0,0,0,8,0,1,0,0,0,0,12,0,1,0,9,21,12,11,36,25,19,21,1,0,12,7,23,0,0,0,0,85,83,24,111,75,25,88,108,34,6,33,45,33,140],
  client: [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,53,0,0,0,0,0,0,0,0,0,20,24,0,0,0,12,0,0,0,0,0,0,0,0,0,0,0,5,4,0,2,0,0,0,0,0,0,0,0,0,5],
  corehome: [0,0,8,0,0,0,1,31,0,4,0,0,18,120,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,15,18,1,1,8,2,0,0,0,5,0,0,0,0,0,0,0,0,0,1,0,28,48,66,4,20,61,0,80,53,20,0]
};

// The places that are not projects.
export const PLACES = {
  sleeper: { name: 'Where you came in', color: '#e0a35a' },
  fall: { name: 'The way down', color: '#ff8162' },
  cortex: { name: 'The cortex', kind: 'Who’s dreaming', color: '#5fd6a8', act: 'Fire a thought', line: 'Every branch runs out to something I built.',
    html: '<p>I’m Elombe, a designer and developer in Jersey City. I lead web development for Core Home’s family of consumer brands, run SWFT Studios, and ship products of my own.</p><p>I can direct the look, write the code, wire up payments and automation, and shoot the video.</p><p class="small">The twigs on each branch are that project’s real git branches. Merged ones curl back in. Open ones end in a loose spark.</p>',
    links: [['/about/', 'About and résumé'], ['/services/', 'Services']] },
  garden: { name: 'The garden', kind: 'Still growing', color: '#8fd06a', act: 'Water everything', line: 'Works in progress, tended until they’re ready to show.', from: '2026-03', links: [] },
  time: { name: 'The timescape', kind: 'When it all happened', color: '#f2c14e', act: 'Turn back time', line: 'A year and a bit of work, folded into a wheel.',
    html: '<p>Every tower is one week of commits since September 2025, read from 16 public repositories. Taller means more commits.</p><ul class="key"><li style="--c:#f2c14e">My own projects</li><li style="--c:#ff7a5e">Client work</li><li style="--c:#4db8a4">Core Home brands</li></ul><p>Wind the slider back and the dreams sink out of the world until the month they began.</p>',
    links: [['/work/', 'See all the work']] },
  wake: { name: 'Let’s talk', kind: 'You’re awake', color: '#ffd9a0', line: 'What have you been dreaming of building?', links: [] }
};

// What is still being built. Each one is a plant in the garden: pick one to see a preview.
// at: where it grows on the island. planted and watered: months of the first and latest commit.
// shot (optional): a 960 x 600 picture. When one is ready to show, give it a case study and a dream, and remove it here.
export const GARDEN = [
  { key: 'steez', name: 'STEEZ!', kind: 'Ski and snowboard sim', stage: 'Nearly in bloom', planted: 'Dec 2026', watered: 'Dec 2026', color: '#c6ff2e', at: [-2, -1.6], shot: '/assets/garden/wip/steez.webp',
    text: 'Learn a trick, see the physics behind it, then ride it down real mountains with friends.' },
  { key: 'parlons', name: 'Parlons', kind: 'French learning app', stage: 'Climbing', planted: 'Nov 2026', watered: 'Dec 2026', color: '#8d8bff', at: [2, -1.6], shot: '/assets/garden/wip/parlons.webp',
    text: 'French through the patterns people reuse in real conversation, about seven minutes a day.' },
  { key: 'greenzone', name: 'Green Zone', kind: 'Map for property scouts', stage: 'First leaves', planted: 'Jul 2026', watered: 'Oct 2026', color: '#4fc26b', at: [2, 1.6], shot: '/assets/garden/wip/green-zone.webp',
    text: 'Paint each street green, yellow or red as you drive, and keep a map of where you want to invest.' },
  { key: 'trainerkit', name: 'Trainer Kit', kind: 'Platform for personal trainers', stage: 'Seedling', planted: 'Mar 2026', watered: 'Oct 2026', color: '#ff8162', at: [-2, 1.6],
    text: 'A website, booking and payments in one place for independent trainers.' }
];

// links: other dream -> the tool or idea they share. from: month the project began.
// size 1 = signature dream, size 0 = smaller vignette. b: m = merged branch, o = open branch.
export const DREAMS = {
  kiosk: { slug: 'only-at-the-kiosk', size: 1, name: 'Only at the Kiosk', dream: 'A newsstand adrift above the clouds', color: '#7aa7ff', own: 'Own brand', kind: 'Editorial commerce', when: 'Nov 2025', from: '2025-11', b: 'mommommmmmomoommommommmmmmmmmmmmmmmmmmmmmommmm',
    spark: 'Drops sell on hype, and hype needs a reason to come back between drops. The brand had product and content but no place that tied them together.',
    work: 'Built the site like a magazine issue, with a live 3D globe, radio, member accounts and a Stripe checkout with its own back office. 113 commits in two weeks.',
    out: 'Magazine, radio, shop and member accounts, shipped in 14 days and selling before Shopify was ready.', nums: [['113', 'commits in 14 days'], ['5', 'sections'], ['7', 'test suites']], links: { swft: 'Stripe', bbme: 'Stripe', finish: 'Three.js' } },
  snooze: { slug: 'snooze-lane', size: 1, name: 'Snooze Lane', dream: 'A sleeper train under a ringing moon', color: '#ff9a3d', own: 'Own product', kind: 'iOS app', when: 'Oct 2025', from: '2025-10', b: 'oooommmmommmooommmmmmmommmmommm',
    spark: 'Time-based alarms fail commuters. Delays and express trains make “wake me in 40 minutes” useless, and phones lose location underground.',
    work: 'Designed and built all of it: a SwiftUI app, a Firebase backend and a Worker that turns three transit feeds into one. On-device alarms and a wake-up call back up the geofence.',
    out: 'Wake-ups that still fire underground, across three transit agencies.', nums: [['115', 'Swift files'], ['3', 'transit agencies'], ['4.0 mi', 'search radius']], links: { lingala: 'Twilio' } },
  lingala: { slug: 'learn-lingala', size: 1, name: 'Learn Lingala', dream: 'A river that answers when you speak', color: '#c8ff3d', own: 'Own product', kind: 'Learning app', when: 'Jul 2026', from: '2026-07', b: 'mm',
    spark: 'Tens of millions of people speak Lingala, yet good learning tools barely exist. Most are word lists.',
    work: 'Wrote the course first, with a hand-built lexicon and tests that fail on unknown words. Then added live chat practice with Claude-powered speakers and full offline lessons.',
    out: 'A free app that goes from zero to conversational, in English or French, with or without signal.', nums: [['227', 'phrases'], ['5', 'levels'], ['11', 'dialogues']], links: { swft: 'Claude API', snooze: 'Twilio' } },
  swft: { slug: 'swft-studios', size: 1, name: 'SWFT Studios', dream: 'A lighthouse that calls clients in', color: '#ff5a1f', own: 'Own studio', kind: 'Agency platform', when: 'Sep 2025', from: '2025-09', b: 'mmmmommooommmmmooommoomomomommmmoomoooommmmmmmmmmmmmmmomomooommmmmooom',
    spark: 'A studio selling growth systems has to run on one. Quotes, deposits, project updates and outreach were all manual.',
    work: 'Services live as data that generates pages, pricing and Stripe links. Added a client portal, an admin dashboard, and AI-drafted outreach that waits for human approval.',
    out: '25 packages payable online, in full, by deposit or monthly.', nums: [['25', 'payable packages'], ['163', 'commits in 5 weeks'], ['8', 'test suites']], links: { kiosk: 'Stripe', lingala: 'Claude API', spice: 'Airtable' } },
  bbme: { slug: 'built-by-me-ez', size: 1, name: 'Built By Me EZ', dream: 'A mountain made of iron plates', color: '#ff5b50', own: 'Client: Omar Ndiaye', kind: 'Web platform', when: 'Nov 2025', from: '2025-11', b: 'mmmmmmm',
    spark: 'Omar’s site looked good but did nothing on its own. Every sale, booking and follow-up was a text message.',
    work: 'Kept the design he liked and put all the logic in one Cloudflare Worker: pay first, get a private booking link, book until the credits run out.',
    out: 'Six training packages sold and booked online, plus merch and a CRM, with no server to maintain.', quote: '“I feel like I’ve taken my personal training business to the next level!” Omar Ndiaye', nums: [['6', 'packages online'], ['15', 'merch links'], ['0', 'servers']], links: { swft: 'Stripe', roller: 'Booking flow' } },
  roller: { slug: 'roller-reels', size: 1, name: 'Roller Reels', dream: 'A midnight road that never ends', color: '#ffb02e', own: 'Client', kind: 'Booking site', when: 'Mar 2026', from: '2026-03', b: 'mmmmommmmmmmmmmmmm',
    spark: 'Riders asked for quotes in DMs. Prices changed per conversation, and nobody knew what they were booking or where to meet.',
    work: 'Published real prices, then turned the quote into a booking flow built for thumbs: one choice per step, with a progress bar styled like a race.',
    out: 'A seven-step booking in under three minutes, with a $100 deposit holding the date.', nums: [['7', 'steps'], ['<3 min', 'to book'], ['$100', 'deposit']], links: { bbme: 'Booking flow', fizz: 'GSAP' } },
  blurred: { slug: 'blurred-lines', size: 1, name: 'Blurred Lines Entertainment', dream: 'A dance floor hung from the moon', color: '#ff4f86', own: 'Client: Yanko Hernando', kind: 'Brand site', when: '2023', from: '2023-08', b: '',
    spark: 'Wedding couples book on feeling. Yanko wanted a site that felt like his events, with video up front and no slow pages.',
    work: 'Designed and built it in Webflow around services, testimonials and his story, then moved it to Cloudflare with the videos on R2.',
    out: 'The whole site and its video now run from the edge.', quote: '“[He] created a website that helped me pack venues and book more gigs.” Yanko Hernando', nums: [['R2', 'video hosting'], ['GA4', 'analytics'], ['Auto', 'deploys']], links: { corehome: 'Webflow', kiosk: 'R2 and D1' } },
  fizz: { slug: 'fizz', size: 1, name: 'FIZZ', dream: 'A bottle the size of a tower, still fizzing', color: '#8fd3ff', own: 'Core Home', kind: 'Brand site and Shopify theme', when: 'May 2026', from: '2026-05', b: 'mmmmooommmmmmmmomommmmmmm',
    spark: 'A bottle that carbonates water anywhere had to feel like a lifestyle. The prototype was slow on phones and buried the story.',
    work: 'Rebuilt every interaction as its own small motion module, retold the homepage as a three-chapter bottle story, and made a Shopify theme to match.',
    out: 'A Webflow prototype became 16 motion modules and a matching store theme.', nums: [['16', 'motion modules'], ['6', 'colorway pages'], ['121', 'commits']], links: { spice: 'GSAP', bklyn: 'Shopify' } },
  finish: { slug: 'finish-library', size: 1, name: 'Finish Library', dream: 'An endless library of vessels', color: '#6fa0ff', own: 'Core Home', kind: 'Internal tool', when: 'May 2026', from: '2026-05', b: 'omo',
    spark: 'Finishes lived in spreadsheets and slide decks, described in words. Teams pictured different things and renders came back wrong.',
    work: 'Imported the factory’s own workbook by script, then designed one screen: material tabs, a finish wheel and a live 3D preview.',
    out: 'One shared 3D source of truth for 108 finishes, live two weeks after the first commit.', nums: [['108', 'finishes in phase 1'], ['4', 'materials'], ['2 wks', 'to go live']], links: { kiosk: 'Three.js', reports: 'Internal tools' } },
  spice: { slug: 'people-of-spice', size: 1, name: 'People of Spice', dream: 'Dunes of paprika, turmeric and salt', color: '#f0b04a', own: 'Core Home', kind: 'Brand site', when: 'Sep 2025', from: '2025-09', b: 'mmm',
    spark: 'Spice jars look alike on a shelf. The difference is where each blend comes from, and the first site could not tell that story.',
    work: 'Made origin the navigation: spice and salt form a globe on the first visit, and a structured CMS builds every blend and recipe page.',
    out: '44 blends from 22 kitchens, explorable from one globe.', nums: [['44', 'blends'], ['22', 'kitchens'], ['61', 'commits']], links: { swft: 'Airtable', winslow: 'GSAP' } },
  bklyn: { slug: 'brooklyn-steel-co', size: 0, name: 'Brooklyn Steel Co.', dream: 'A bridge poured from espresso', color: '#d9a35f', own: 'Core Home', kind: 'Shopify store', when: 'Nov 2025', from: '2025-11', b: '',
    spark: 'Old cookware cluttered the store, and machine owners had nowhere to buy parts or register.', work: 'Cleaned the catalog, built the support side of owning a machine, then launched the PrecisionPour on its own theme.', out: 'A launch, a parts range and a help center in one store.', nums: [['53', 'products live'], ['11', 'parts'], ['12', 'help articles']], links: { thyme: 'Shopify', fizz: 'Shopify' } },
  manna: { slug: 'manna-hydration', size: 0, name: 'Manna Hydration', dream: 'A spring that pours itself', color: '#a9c7a4', own: 'Core Home', kind: 'Shopify store', when: 'Aug 2023', from: '2023-08', b: '',
    spark: 'Bottles look similar online. Shoppers need help choosing and a reason to come back.', work: 'Led with people using the product, and guided discovery with a “find your match” path.', out: 'A lifestyle-first storefront with guided bottle discovery.', nums: [], links: { tal: 'Shopify' } },
  tal: { slug: 'tal-hydration', size: 0, name: 'TAL Hydration', dream: 'Stepping stones for every size of thirst', color: '#e2cb62', own: 'Core Home', kind: 'Shopify store', when: 'Aug 2023', from: '2023-08', b: '',
    spark: 'A broad line, from kids’ bottles to coffee tumblers, sold both direct and at Walmart.', work: 'Organised the store by how people use the product, with a clear retail path.', out: 'Shop by use, or hand off to Walmart in one tap.', nums: [], links: { manna: 'Shopify' } },
  thyme: { slug: 'thyme-and-table', size: 0, name: 'Thyme & Table', dream: 'A supper set for giants', color: '#e08a4a', own: 'Core Home', kind: 'Shopify store', when: 'Aug 2023', from: '2023-08', b: '',
    spark: 'Hundreds of kitchen products in very different categories, sold under one brand.', work: 'Organised the store by the kitchen journey: prep, cook, serve, drink.', out: 'Hundreds of products, arranged the way people cook.', nums: [], links: { bklyn: 'Shopify' } },
  winslow: { slug: 'winslow-pantry', size: 0, name: 'Winslow Pantry', dream: 'A Saturday market in three languages', color: '#8fb9d8', own: 'Core Home', kind: 'Brand site', when: 'Oct 2026', from: '2026-10', b: 'm',
    spark: 'Launch a brand in three languages with real accessibility, quickly.', work: 'Kept every word in translation files and made the build fail on style or SEO mistakes.', out: 'Three languages, WCAG 2.2 AA, live in one day.', nums: [['3', 'languages'], ['AA', 'WCAG 2.2'], ['1 day', 'to live']], links: { alder: 'Generated pages' } },
  alder: { slug: 'alder-meadow', size: 0, name: 'Alder Meadow', dream: 'A meadow that grows kitchen tools', color: '#b3c98c', own: 'Core Home', kind: 'Brand site', when: 'Oct 2026', from: '2026-10', b: 'm',
    spark: 'Products sell through stores first, so the site had to send people to a shelf, not a cart.', work: 'One catalog file generates every product page and the store finder.', out: 'A brand guide turned into a live site, ready to switch on buying per product.', nums: [['4', 'shop categories'], ['1', 'catalog file'], ['3', 'commits']], links: { winslow: 'Generated pages' } },
  corehome: { slug: 'core-home', size: 0, name: 'corehome.com', dream: 'A house built of 27 smaller houses', color: '#e2c27c', own: 'Core Home', kind: 'Corporate site', when: 'Aug 2023', from: '2023-08', b: '',
    spark: 'California’s AB1200 law asks for chemical disclosure on cookware, and the first version could not scale.', work: 'Rebuilt the CMS as four linked collections with one searchable window on top.', out: '898 compliance records, findable from one place.', nums: [['898', 'records'], ['27', 'brands'], ['36', 'chemicals']], links: { blurred: 'Webflow', reports: 'Core Home brands' } },
  reports: { slug: 'core-home-reports', size: 0, name: 'Project Reports', dream: 'An observatory that watches the work', color: '#4dff7c', own: 'Core Home', kind: 'Internal dashboard', when: 'Nov 2025', from: '2025-11', b: 'mm',
    spark: 'Leadership wanted to know what the web team shipped without reading commit logs.', work: 'Gathers GitHub activity from every brand repo and rewrites it in plain language.', out: 'Commit logs became reports anyone can read.', nums: [['27', 'brands tracked'], ['56', 'commits']], links: { finish: 'Internal tools', corehome: 'Core Home brands' } },
  alpha: { slug: 'alpha-ministries-international', size: 0, name: 'Alpha Ministries International', dream: 'A chapel lit from the inside', color: '#f3d27a', own: 'Client', kind: 'Webflow site', when: '2025', from: '2025-06', b: '',
    spark: 'Ministries and events were scattered, and giving was hard to find.', work: 'Structured the site around what visitors come for, in a CMS volunteers can update.', out: 'Ministries, events, leadership and giving, one click from home.', nums: [], links: { blurred: 'Webflow' } }
};
