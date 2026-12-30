// One-off script: replaces all existing articles with 26 showcase articles
// covering every homepage section, category, content type, and admin status.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Article = require('../src/models/Article');
const Category = require('../src/models/Category');
const Comment = require('../src/models/Comment');
const User = require('../src/models/User');

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);

const makeBody = (lead, p2, quote, p3, p4) => `
<p>${lead}</p>
<p>${p2}</p>
<blockquote>${quote}</blockquote>
<h2>Key Findings on the Ground</h2>
<p>${p3}</p>
<p>${p4}</p>
`.trim();

// Curated Unsplash photography (verified landscape high-res URLs)
const PHOTOS = {
  courthouse:   'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=1200&h=675&fit=crop&auto=format&q=80',
  parliament:   'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=1200&h=675&fit=crop&auto=format&q=80',
  protest:      'https://images.unsplash.com/photo-1591189863430-ab87e120f512?w=1200&h=675&fit=crop&auto=format&q=80',
  newspaper:    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1200&h=675&fit=crop&auto=format&q=80',
  library:      'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=1200&h=675&fit=crop&auto=format&q=80',
  classroom:    'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1200&h=675&fit=crop&auto=format&q=80',
  street:       'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=1200&h=675&fit=crop&auto=format&q=80',
  delhi:        'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=1200&h=675&fit=crop&auto=format&q=80',
  hands:        'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=1200&h=675&fit=crop&auto=format&q=80',
  microphone:   'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1200&h=675&fit=crop&auto=format&q=80',
  cityNight:    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1200&h=675&fit=crop&auto=format&q=80',
  science:      'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1200&h=675&fit=crop&auto=format&q=80',
  globe:        'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=1200&h=675&fit=crop&auto=format&q=80',
  stadium:      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&h=675&fit=crop&auto=format&q=80',
  cinema:       'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&h=675&fit=crop&auto=format&q=80',
  typewriter:   'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200&h=675&fit=crop&auto=format&q=80',
  crowd:        'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&h=675&fit=crop&auto=format&q=80',
  rain:         'https://images.unsplash.com/photo-1433863448220-78aaa064ff47?w=1200&h=675&fit=crop&auto=format&q=80',
  train:        'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=1200&h=675&fit=crop&auto=format&q=80',
  books:        'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&h=675&fit=crop&auto=format&q=80',
  tech:         'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&h=675&fit=crop&auto=format&q=80',
  women:        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=1200&h=675&fit=crop&auto=format&q=80',
  diplomacy:    'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=1200&h=675&fit=crop&auto=format&q=80',
  market:       'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?w=1200&h=675&fit=crop&auto=format&q=80',
  river:        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1200&h=675&fit=crop&auto=format&q=80',
  desk:         'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1200&h=675&fit=crop&auto=format&q=80',
};

async function run() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run destructive seed script in production!');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const cats = await Category.find({}).lean();
  const byName = (name) => cats.find((c) => c.name.toLowerCase() === name.toLowerCase())?._id || cats[0]._id;

  const admin = await User.findOne({ email: 'admin@theasr.com' }).lean();
  const contrib = await User.findOne({ role: 'contributor' }).lean();
  const authorA = admin?._id;
  const authorB = contrib?._id || authorA;

  if (!authorA) throw new Error('No admin user found in DB');

  const delArticles = await Article.deleteMany({});
  const delComments = await Comment.deleteMany({});
  console.log(`Deleted ${delArticles.deletedCount} articles and ${delComments.deletedCount} comments.`);

  const articlesData = [
    // 1. HERO (sole isFeatured)
    {
      title: 'Inside India’s Quiet Constitutional Shift: How Local Courts Are Redefining Bail Rights',
      subtitle: 'A six-month review of 420 district court orders reveals a sharp widening gap between Supreme Court precedent and everyday legal reality.',
      excerpt: 'A six-month investigation of 420 district court orders documents how bail jurisprudence is shifting unevenly across northern and western states.',
      category: byName('Law & Justice'),
      contentType: 'investigation',
      status: 'published',
      isFeatured: true,
      isBreaking: true,
      isMustRead: true,
      views: 18420,
      readTime: 9,
      publishedAt: hoursAgo(2),
      author: authorA,
      tags: ['judiciary', 'bail', 'constitution', 'human-rights'],
      featuredImage: { url: PHOTOS.courthouse, alt: 'Courthouse pillars representing India’s judicial system', credit: 'Unsplash Editorial' },
      body: makeBody(
        'Across twenty-eight district courts reviewed by The Orbis Journal, petitioners facing non-violent charges waited an average of 74 days for a substantive bail hearing — nearly triple the benchmark laid down by the Supreme Court.',
        'Interviews with forty-two defence lawyers, retired magistrates, and legal-aid volunteers point to a combination of overwhelmed dockets, shifting prosecution standards, and inconsistent application of recent appellate rulings.',
        '“The law on paper has never been clearer, yet the distance between the capital’s courtrooms and a district lock-up keeps growing.”',
        'Our dataset tracked filing dates, hearing adjournments, and final outcomes across rural and semi-urban jurisdictions between June and December.',
        'Legal scholars argue that mandatory digital tracking of bail timelines and dedicated remand counsel could cut pre-trial incarceration dramatically without legislative overhaul.'
      ),
    },
    // 2. Breaking #2
    {
      title: 'Parliamentary Panel Flags Sharp Drop in Urban Housing Allocations for Low-Income Families',
      subtitle: 'Committee urges immediate restoration of rental subsidy grants across twelve rapidly expanding metro regions.',
      excerpt: 'A bipartisan parliamentary panel warns that declining affordable housing allocations risk deepening informal settlement growth in 2026.',
      category: byName('Politics'),
      contentType: 'news',
      status: 'published',
      isBreaking: true,
      views: 11240,
      readTime: 4,
      publishedAt: hoursAgo(4),
      author: authorA,
      tags: ['housing', 'parliament', 'policy'],
      featuredImage: { url: PHOTOS.parliament, alt: 'Parliament building facade at dusk', credit: 'Unsplash' },
      body: makeBody(
        'The standing committee on urban affairs released its winter assessment on Monday, noting a 22 per cent contraction in completed affordable units over the past two fiscal cycles.',
        'Officials cited rising land acquisition costs and delayed state matching grants as the primary bottlenecks holding up sanctioned projects.',
        '“Cities cannot grow solely on commercial towers while the workers who build and run them are pushed thirty kilometres past the transit grid.”',
        'The panel recommended ring-fencing municipal rental vouchers and publishing quarterly ward-level occupancy dashboards.',
        'Housing ministries are expected to submit an action-taken report before the next budget session convenes.'
      ),
    },
    // 3. Breaking #3
    {
      title: 'Supreme Court Seeks Fresh Data on Digital Welfare Exclusions Across Six States',
      subtitle: 'Civil society petitioners report thousands of ration and pension holders temporarily locked out after biometric mismatches.',
      excerpt: 'The bench gave state governments four weeks to submit audited counts of failed biometric authentications and grievance resolutions.',
      category: byName('Minorities'),
      contentType: 'verified-report',
      status: 'published',
      isBreaking: true,
      isMustRead: true,
      isVerified: true,
      views: 14650,
      readTime: 6,
      publishedAt: hoursAgo(6),
      author: authorB,
      tags: ['welfare', 'biometrics', 'verified', 'rights'],
      featuredImage: { url: PHOTOS.delhi, alt: 'Government district in New Delhi at sunrise', credit: 'Unsplash' },
      body: makeBody(
        'Hearing a cluster of public interest petitions, the Supreme Court asked six state food and civil supplies departments to disclose exact figures on offline fallback compliance.',
        'Independent field audits cited in the petition show that elderly manual labourers and residents with worn fingerprints disproportionately face delays at point-of-sale terminals.',
        '“An algorithm should never stand between a family and the monthly grain entitlement guaranteed to them by law.”',
        'Our verification team cross-checked complaint logs across three districts and confirmed manual override registers were missing at nearly half the visited depots.',
        'Advocates welcomed the court’s timeline, noting that transparent monthly reporting could immediately restore stalled disbursements.'
      ),
    },
    // 4. Opinion #1
    {
      title: 'Why Independent Local Newsrooms Matter More Than Ever in an Era of Algorithmic Feeds',
      subtitle: 'National headlines move fast, but civic accountability still begins in municipal council meetings and district offices.',
      excerpt: 'When regional reporting disappears, communities lose the earliest warning system for policy failures and rights violations.',
      category: byName('Opinion'),
      contentType: 'opinion',
      status: 'published',
      views: 8420,
      readTime: 5,
      publishedAt: hoursAgo(9),
      author: authorA,
      isGuestAuthor: true,
      guestAuthorName: 'Meera Krishnan',
      guestAuthorBio: 'Media researcher and former regional bureau editor covering South Asian civic journalism.',
      tags: ['media', 'opinion', 'democracy'],
      featuredImage: { url: PHOTOS.newspaper, alt: 'Morning newspapers arranged on a wooden desk', credit: 'Unsplash' },
      body: makeBody(
        'Every year, fewer reporters sit through four-hour municipal budget hearings or read hundred-page tender notices line by line.',
        'Social feeds reward outrage and national spectacle, quietly starving the slow, unglamorous beat reporting that actually fixes broken drains and exposes local graft.',
        '“A healthy democracy runs on boring documents read carefully by someone whose only loyalty is to the reader.”',
        'Reader-funded newsrooms are proving there is still a durable audience willing to support calm, verified, evidence-first reporting.',
        'Investing in local journalism is not nostalgia for print — it is basic civic infrastructure.'
      ),
    },
    // 5. Opinion #2
    {
      title: 'The Quiet Cost of Exam Delays: A Generation Waiting in Limbo for Public Careers',
      subtitle: 'Postponed recruitment cycles are reshaping household budgets and mental health far beyond metropolitan coaching hubs.',
      excerpt: 'Chronic uncertainty in public-sector recruitment is turning early adulthood into an open-ended waiting room for millions.',
      category: byName('Opinion'),
      contentType: 'opinion',
      status: 'published',
      views: 7210,
      readTime: 6,
      publishedAt: hoursAgo(14),
      author: authorB,
      tags: ['education', 'jobs', 'youth', 'opinion'],
      featuredImage: { url: PHOTOS.library, alt: 'Students studying in a quiet reading room', credit: 'Unsplash' },
      body: makeBody(
        'Behind every rescheduled examination circular is a family stretching savings for another six months of rent, books, and bus fares.',
        'Transparent calendars and independent audit boards for recruitment agencies would restore trust overnight without adding a single rupee to the wage bill.',
        '“Young people are not asking for guarantees — only for a fair clock that everyone agrees to respect.”',
        'When timelines collapse repeatedly, talented candidates drop out entirely, weakening the very public institutions recruitment exists to strengthen.',
        'Reforming examination governance deserves the same urgency as headline industrial policy.'
      ),
    },
    // 6. Opinion #3
    {
      title: 'Rebuilding Trust in Public Healthcare Starts With Listening to Community Health Workers',
      subtitle: 'Frontline ASHA and anganwadi staff carry the heaviest load of rural health outreach with the least institutional voice.',
      excerpt: 'Meaningful healthcare reform must treat frontline women workers as skilled professionals rather than low-cost volunteers.',
      category: byName('Gender & Rights'),
      contentType: 'opinion',
      status: 'published',
      views: 6890,
      readTime: 5,
      publishedAt: hoursAgo(20),
      author: authorA,
      tags: ['healthcare', 'gender', 'labour', 'opinion'],
      featuredImage: { url: PHOTOS.women, alt: 'Portrait of a woman leader in an office setting', credit: 'Unsplash' },
      body: makeBody(
        'During every public health emergency of the past decade, community health workers knocked on doors before any other institution arrived.',
        'Yet their stipends remain delayed, digital reporting workloads have doubled, and their field insights rarely reach state policy tables.',
        '“No dashboard can replace the trust built by a neighbour who knows every expectant mother on the lane by name.”',
        'Formal pay structures, timely reimbursements, and safer working conditions would yield immediate returns in maternal and child health outcomes.',
        'Listening to frontline staff is the simplest, highest-leverage reform available to public health leaders.'
      ),
    },
    // 7. Must Read / Ground Report
    {
      title: 'Along the Shifting Riverbank: Families Living on the Edge of Annual Monsoon Erosion',
      subtitle: 'Field dispatch from Assam and Bihar where shrinking islands redraw village maps after every heavy season.',
      excerpt: 'Each monsoon erases fertile plots and school buildings, forcing riverine communities into repeated cycles of displacement.',
      category: byName('Minorities'),
      contentType: 'ground-report',
      status: 'published',
      isMustRead: true,
      views: 12930,
      readTime: 8,
      publishedAt: hoursAgo(26),
      author: authorB,
      tags: ['climate', 'displacement', 'ground-report', 'monsoon'],
      featuredImage: { url: PHOTOS.river, alt: 'Wide river winding past green valley banks', credit: 'Unsplash' },
      body: makeBody(
        'At dawn, the ferry departs forty minutes later than it did last summer because the sandbar shifted overnight.',
        'For families settled along the braided river channels, permanence is measured in seasons rather than generations.',
        '“We don’t leave because we want to move. We leave the week the courtyard becomes part of the river.”',
        'Local teachers now pack blackboards and registers onto boats whenever embankments show fresh hairline cracks.',
        'Resilience planners call for portable land records and dignified relocation grants tied to real livelihood access.'
      ),
    },
    // 8. Must Read / Hate Observer
    {
      title: 'Mapping Online Rumours: How Small Messaging Groups Amplify False Claims Before Elections',
      subtitle: 'A data-backed look at recycled video clips, synthetic audio, and the rapid rise of local fact-checking desks.',
      excerpt: 'Investigators traced 1,100 viral clips and found over 60 per cent were old footage stripped of original context.',
      category: byName('Hate Observer'),
      contentType: 'investigation',
      status: 'published',
      isMustRead: true,
      views: 15800,
      readTime: 7,
      publishedAt: hoursAgo(32),
      author: authorA,
      tags: ['misinformation', 'fact-check', 'elections', 'digital-rights'],
      featuredImage: { url: PHOTOS.tech, alt: 'Close-up of circuit pathways representing digital networks', credit: 'Unsplash' },
      body: makeBody(
        'Long before a misleading clip reaches public timelines, it typically circulates through dozens of small regional chat groups.',
        'Our monitoring desk logged viral videos over ninety days and traced repeated bursts to recycled footage from unrelated cities and prior years.',
        '“Speed beats nuance every single time unless verification reaches the very same screen where the rumour began.”',
        'Regional-language fact-checkers say short audio debunkers outperform long written articles by nearly four to one.',
        'Digital literacy drives in schools and public libraries remain the most durable long-term safeguard.'
      ),
    },
    // 9. Double Lens A
    {
      title: 'Double Lens: Two Cities, Two Eviction Drives — How Notice Periods Changed Everything',
      subtitle: 'Comparing legal compliance and rehabilitation outcomes in Pune and Surat during 2026 road-widening projects.',
      excerpt: 'When two neighbouring cities faced identical infrastructure deadlines, only one completed relocation without prolonged litigation.',
      category: byName('Politics'),
      contentType: 'double-lens',
      status: 'published',
      views: 9120,
      readTime: 7,
      publishedAt: hoursAgo(40),
      author: authorA,
      tags: ['urban-policy', 'double-lens', 'housing'],
      featuredImage: { url: PHOTOS.cityNight, alt: 'Aerial view of an expanding metropolitan skyline', credit: 'Unsplash' },
      body: makeBody(
        'Both municipal corporations invoked identical highway expansion mandates within weeks of each other.',
        'Where Pune issued ninety-day bilingual notices and mapped transit routes to replacement housing, Surat rushed demolitions ahead of winter rains.',
        '“Process is not a delay to development — it is the difference between a public project and a humanitarian crisis.”',
        'Six months later, school retention and household income held steady in the first relocation site while disputes stalled construction in the second.',
        'The side-by-side record offers a clear blueprint for humane urban planning.'
      ),
    },
    // 10. Double Lens B
    {
      title: 'Double Lens: Why One District’s Public Library Network Thrived While Another Closed',
      subtitle: 'Inside the funding and community governance choices that turned quiet reading rooms into civic hubs.',
      excerpt: 'Two districts with nearly identical budgets saw sharply different outcomes for their public library revival programmes.',
      category: byName('Education & Culture'),
      contentType: 'double-lens',
      status: 'published',
      views: 6430,
      readTime: 6,
      publishedAt: hoursAgo(48),
      author: authorB,
      tags: ['education', 'libraries', 'double-lens', 'culture'],
      featuredImage: { url: PHOTOS.books, alt: 'Rows of hardcover books stacked in a library', credit: 'Unsplash' },
      body: makeBody(
        'At launch, both districts promised wifi, exam preparation shelves, and evening hours for working students.',
        'One formed neighbourhood reader committees with transparent book-purchase logs; the other outsourced maintenance without local oversight.',
        '“A library survives when residents feel it belongs to them rather than to a locked filing cabinet.”',
        'Attendance tripled in the community-governed branches within a year, especially among first-generation college women.',
        'Small governance details routinely decide whether public investments flourish or fade.'
      ),
    },
    // 11. Through the Lens (Photo Essay #1)
    {
      title: 'Through the Lens: Dawn Shift at Asia’s Largest Wholesale Flower and Produce Market',
      subtitle: 'Before commuters wake, thousands of loaders, growers, and auctioneers set the price of the city’s day.',
      excerpt: 'A visual essay documenting the rhythm, camaraderie, and endurance of overnight market workers between 3 a.m. and sunrise.',
      category: byName('Education & Culture'),
      contentType: 'photo-essay',
      status: 'published',
      views: 10340,
      readTime: 4,
      publishedAt: hoursAgo(56),
      author: authorB,
      tags: ['photo', 'photo-essay', 'labour', 'cities'],
      featuredImage: { url: PHOTOS.market, alt: 'Vibrant outdoor wholesale market stall at morning light', credit: 'Unsplash' },
      body: makeBody(
        'By 3:15 a.m., diesel trucks idle bumper to bumper under sodium lamps while tea stalls already whistle along the narrow alleys.',
        'Every basket lifted before sunrise travels across three neighbourhoods by breakfast.',
        '“Nobody notices the hours it takes to keep a city fed — until a single wheel stops turning.”',
        'Photographed over four consecutive winter mornings, this essay follows three generations working the same loading bay.',
        'By 8 a.m., only crushed marigold petals and damp chalk tallies remain on the concrete.'
      ),
    },
    // 12. Through the Lens (Photo Essay #2)
    {
      title: 'Through the Lens: Last Trains Home — Portraits of India’s Daily Suburban Commuters',
      subtitle: 'Along crowded steel corridors, strangers carve quiet pockets of reading, rest, and friendship.',
      excerpt: 'A photo essay capturing the choreography and humanity inside the final evening commuter trains.',
      category: byName('Education & Culture'),
      contentType: 'photo-essay',
      status: 'published',
      views: 8760,
      readTime: 4,
      publishedAt: hoursAgo(64),
      author: authorA,
      tags: ['photo', 'photo-essay', 'railways', 'everyday-life'],
      featuredImage: { url: PHOTOS.train, alt: 'Passenger train curving through open landscape', credit: 'Unsplash' },
      body: makeBody(
        'The 9:42 p.m. local carries office clerks, hospital nurses, college tutors, and bakers sharing the same humming carriage.',
        'Over decades, identical coaches have doubled as study rooms, card clubs, and silent recovery spaces after twelve-hour shifts.',
        '“The window seat is where you finally stop being an employee and remember who you are.”',
        'Each photograph documents the fleeting light of passing platforms and quiet gestures of everyday solidarity.',
        'Public transit remains the truest democratic square in modern urban life.'
      ),
    },
    // 13. Through the Lens (Photo Essay #3)
    {
      title: 'Through the Lens: Monsoon Over Old Quarter Lanes and Vanishing Courtyard Homes',
      subtitle: 'Architectural heritage meets changing rainfall patterns in historic neighbourhoods across the subcontinent.',
      excerpt: 'Rain-soaked tiles, brass gutters, and carved verandas reveal how older cities were built to breathe with the monsoon.',
      category: byName('Education & Culture'),
      contentType: 'photo-essay',
      status: 'published',
      views: 7940,
      readTime: 5,
      publishedAt: hoursAgo(72),
      author: authorB,
      tags: ['photo', 'photo-essay', 'architecture', 'monsoon'],
      featuredImage: { url: PHOTOS.rain, alt: 'Heavy monsoon rain falling over lush hillside', credit: 'Unsplash' },
      body: makeBody(
        'Old courtyard homes were engineered centuries ago to harvest rain, cool interiors naturally, and shelter neighbours during sudden squalls.',
        'As modern concrete replaces porous stone lanes, cloudbursts linger longer on the surface.',
        '“Every restored lime-plaster wall is both a memory and a practical climate lesson.”',
        'Conservation architects are now pairing traditional drainage geometry with contemporary flood sensors.',
        'Preserving historic quarters is increasingly recognized as smart adaptation, not merely aesthetics.'
      ),
    },
    // 14. Science & Technology
    {
      title: 'Open-Source Climate Models Are Giving Small Towns Their First Hyper-Local Heat Alerts',
      subtitle: 'University labs and municipal engineers collaborate on neighbourhood-level thermal forecasting.',
      excerpt: 'Affordable sensor meshes and open weather models are helping smaller cities prepare days earlier for extreme heatwaves.',
      category: byName('Science & Technology'),
      contentType: 'explainer',
      status: 'published',
      views: 6810,
      readTime: 6,
      publishedAt: hoursAgo(80),
      author: authorA,
      tags: ['science', 'climate', 'technology', 'explainer'],
      featuredImage: { url: PHOTOS.science, alt: 'Laboratory glassware used for environmental analysis', credit: 'Unsplash' },
      body: makeBody(
        'City-wide temperature averages often miss the four-degree spike experienced inside dense tin-roof neighbourhoods.',
        'By combining public satellite imagery with low-cost street sensors, local colleges are issuing ward-specific heat advisories 72 hours ahead.',
        '“When warnings speak in street names instead of regional codes, families actually have time to adapt.”',
        'Municipal water tankers and shaded cooling rooms can now be pre-positioned before noon temperatures peak.',
        'Open licensing lets any district replicate the system at a fraction of commercial vendor fees.'
      ),
    },
    // 15. International
    {
      title: 'Global South Delegates Push for Debt-for-Climate Swaps at Geneva Finance Summit',
      subtitle: 'Coalition calls for binding relief frameworks linking conservation milestones to sovereign debt restructuring.',
      excerpt: 'Finance ministers from eighteen climate-vulnerable nations urged lenders to replace costly emergency loans with predictable resilience grants.',
      category: byName('International'),
      contentType: 'news',
      status: 'published',
      views: 7520,
      readTime: 5,
      publishedAt: hoursAgo(90),
      author: authorA,
      tags: ['international', 'climate-finance', 'diplomacy'],
      featuredImage: { url: PHOTOS.diplomacy, alt: 'International summit hall with delegates seated', credit: 'Unsplash' },
      body: makeBody(
        'Speaking on behalf of eighteen developing economies, delegates framed rising debt-service costs as the single biggest barrier to green transition.',
        'Negotiators highlighted pilot agreements that redirected interest payments directly into coastal restoration and solar microgrids.',
        '“Countries cannot rebuild after every storm using money borrowed at punitive commercial rates.”',
        'Multilateral lenders signalled openness to standardized verification metrics before the autumn plenary.',
        'Advocacy groups will monitor whether pledges translate into signed term sheets this year.'
      ),
    },
    // 16. International #2
    {
      title: 'Explainer: How Cross-Border Remittances Keep Millions of Rural Households Resilient',
      subtitle: 'A plain-language guide to transfer fees, exchange corridors, and the quiet power of family savings.',
      excerpt: 'Remittances remain larger than foreign aid in dozens of economies — yet hidden transfer fees still eat billions each year.',
      category: byName('International'),
      contentType: 'explainer',
      status: 'published',
      views: 5340,
      readTime: 5,
      publishedAt: hoursAgo(102),
      author: authorB,
      tags: ['international', 'economy', 'explainer'],
      featuredImage: { url: PHOTOS.globe, alt: 'World map highlighting global migration corridors', credit: 'Unsplash' },
      body: makeBody(
        'Every month, migrant workers send small, steady transfers home that fund school uniforms, clinic visits, and roof repairs.',
        'Cutting average transfer fees by just two percentage points would return tens of billions directly to working households annually.',
        '“Remittances are the world’s most efficient direct-transfer network, powered entirely by family care.”',
        'Interoperable instant-payment rails between central banks are steadily narrowing legacy wire spreads.',
        'Transparent fee comparison tools help families keep more of every hard-earned paycheque.'
      ),
    },
    // 17. Sports
    {
      title: 'Beyond the Stadiums: How Rural Athletics Academies Are Producing India’s Next Track Stars',
      subtitle: 'Improvised clay tracks, dedicated coaches, and dawn training groups are reshaping competitive sport.',
      excerpt: 'From dusty village grounds to national podiums, grassroots coaching networks are widening access to Olympic disciplines.',
      category: byName('Sports'),
      contentType: 'features',
      status: 'published',
      views: 6180,
      readTime: 6,
      publishedAt: hoursAgo(116),
      author: authorB,
      tags: ['sports', 'youth', 'grassroots'],
      featuredImage: { url: PHOTOS.stadium, alt: 'Athletes lining up on a bright running track', credit: 'Unsplash' },
      body: makeBody(
        'Long before synthetic turf arrives in small towns, volunteer coaches mark 400-metre lanes with lime powder and borrowed stopwatches.',
        'Over the past five years, scholarship scouts have begun turning up at district meets that once passed unnoticed.',
        '“Talent was never concentrated in metro cities — only opportunity was.”',
        'Nutrition support and certified sports-injury clinics remain the missing links holding back promising teenagers.',
        'Investing early in community tracks broadens the medal pipeline while keeping schools healthier.'
      ),
    },
    // 18. Entertainment
    {
      title: 'The Quiet Rise of Regional Documentary Cinema Finding Audiences Beyond Film Festivals',
      subtitle: 'Independent filmmakers pair micro-budgets with community screenings to tell nuanced local stories.',
      excerpt: 'From intimate portraits to investigative essays, regional documentaries are carving out loyal grassroots viewership.',
      category: byName('Entertainment'),
      contentType: 'interview',
      status: 'published',
      views: 4920,
      readTime: 7,
      publishedAt: hoursAgo(128),
      author: authorA,
      tags: ['cinema', 'documentary', 'culture', 'interview'],
      featuredImage: { url: PHOTOS.cinema, alt: 'Dimly lit independent cinema theatre seating', credit: 'Unsplash' },
      body: makeBody(
        'When streaming platforms passed on a small Marathi environmental documentary, its director toured forty college halls instead.',
        'Nearly every screening ended in a ninety-minute Q&A that outlasted the film itself.',
        '“Sometimes the right audience isn’t a million passive clicks — it’s three hundred neighbours in one room.”',
        'A wave of young editors and sound designers now collaborates across languages to share distribution costs.',
        'Film societies say packed weekend screenings prove curiosity for patient storytelling is thriving.'
      ),
    },
    // 19. Gender & Rights
    {
      title: 'Night Shifts and Safe Streets: What Women Workers Say Cities Still Get Wrong After 9 P.M.',
      subtitle: 'Transport gaps, dark last-mile stretches, and missing rest facilities shape career choices every evening.',
      excerpt: 'Interviews with hospital staff, call-centre workers, and factory technicians map the practical fixes that make night work genuinely safe.',
      category: byName('Gender & Rights'),
      contentType: 'community-voice',
      status: 'published',
      views: 7850,
      readTime: 6,
      publishedAt: hoursAgo(140),
      author: authorB,
      tags: ['gender', 'safety', 'cities', 'community-voice'],
      featuredImage: { url: PHOTOS.street, alt: 'Warm evening lights along a bustling Indian street', credit: 'Unsplash' },
      body: makeBody(
        'When public buses stop running at 9:30 p.m., the invisible curfew hits women workers first.',
        'Respondents consistently ranked reliable street lighting, predictable bus timers, and open public restrooms ahead of heavy surveillance cameras.',
        '“Safety is not a slogan painted on a billboard — it is a well-lit bus stop with a timetable you can trust.”',
        'Cities that extended late-evening shuttle loops saw immediate jumps in female workforce participation.',
        'Urban safety audits led directly by night-shift workers deliver faster, smarter fixes.'
      ),
    },
    // 20. Community Voice
    {
      title: 'In Their Words: First-Generation Scholars on Navigating University Campuses Far From Home',
      subtitle: 'Four students reflect on language barriers, quiet mentorship, and finding belonging during their first semester.',
      excerpt: 'Four first-generation undergraduates share candid reflections on what helped them stay, thrive, and feel seen on campus.',
      category: byName('Education & Culture'),
      contentType: 'community-voice',
      status: 'published',
      views: 5610,
      readTime: 5,
      publishedAt: hoursAgo(152),
      author: authorB,
      tags: ['education', 'students', 'community-voice'],
      featuredImage: { url: PHOTOS.classroom, alt: 'Bright university classroom prepared for morning lecture', credit: 'Unsplash' },
      body: makeBody(
        'Arriving with a single trunk and decades of family hope can make even a library desk feel intimidating in week one.',
        'Each student we spoke with credited one patient faculty mentor or peer study circle with keeping them enrolled through finals.',
        '“Nobody taught us the unwritten rules — until a senior stayed back after tea to show us how the system works.”',
        'Formal bilingual orientation guides and transparent scholarship disbursals dramatically lower early dropout rates.',
        'Higher education fulfills its promise only when entry is matched with lasting support.'
      ),
    },
    // 21. Hate Observer / Interview
    {
      title: 'Interview: How Independent Archivists Preserve Disappearing Oral Histories Before They Vanish',
      subtitle: 'A conversation with the founders of a volunteer audio archive recording folk songs and local testimonies.',
      excerpt: ' armed with portable recorders and open metadata standards, small archives are safeguarding fragile community memory.',
      category: byName('Hate Observer'),
      contentType: 'interview',
      status: 'published',
      views: 4480,
      readTime: 8,
      publishedAt: hoursAgo(168),
      author: authorA,
      tags: ['history', 'archive', 'interview', 'culture'],
      featuredImage: { url: PHOTOS.microphone, alt: 'Broadcast microphone set up for an oral history interview', credit: 'Unsplash' },
      body: makeBody(
        'Every time an elder passes away without a recording, a small library of regional idioms and lived history closes forever.',
        'Volunteer archivists are travelling with simple handheld kits, indexing tapes in open formats anyone can listen to free of charge.',
        '“History doesn’t live only in stone monuments — it lives in the way a grandmother remembers a quiet street.”',
        'Ethical consent and community ownership sit at the heart of every uploaded recording.',
        'Their catalogue has already passed 1,400 hours across nine languages.'
      ),
    },
    // 22. Law & Justice / Solidarity
    {
      title: 'Community Legal Clinics Are Cutting Small-Dispute Backlogs Before They Ever Reach Trial',
      subtitle: 'Volunteer mediators help neighbours resolve wage, tenancy, and documentation disputes in weeks instead of years.',
      excerpt: 'Neighbourhood legal-aid desks are demonstrating that accessible early advice saves families both time and court fees.',
      category: byName('Law & Justice'),
      contentType: 'features',
      status: 'published',
      views: 5930,
      readTime: 5,
      publishedAt: hoursAgo(184),
      author: authorA,
      tags: ['law', 'legal-aid', 'community'],
      featuredImage: { url: PHOTOS.hands, alt: 'Community volunteers joining hands in solidarity', credit: 'Unsplash' },
      body: makeBody(
        'Most civil disputes start small: an unpaid month of wages, a missing name correction, or a disputed security deposit.',
        'When families get clear legal guidance in the first week, over seventy per cent of cases settle amicably outside court.',
        '“Justice shouldn’t require three bus rides and a year of missed work just to read a notice correctly.”',
        'Law schools pairing final-year clinics with local libraries are rapidly expanding reach at minimal cost.',
        'Expanding preventive legal aid remains one of the quickest ways to ease India’s judicial backlog.'
      ),
    },
    // 23. DRAFT #1 (for Admin Dashboard pipeline chart!)
    {
      title: 'Draft: State Audit Reveals Uneven Spending on Rural Drinking Water Testing Labs',
      subtitle: 'Working draft pending final response from two district engineering offices.',
      excerpt: 'Preliminary audit records show sharp disparities in functional water quality testing infrastructure.',
      category: byName('Science & Technology'),
      contentType: 'investigation',
      status: 'draft',
      views: 0,
      readTime: 6,
      author: authorA,
      tags: ['water', 'audit', 'draft'],
      featuredImage: { url: PHOTOS.typewriter, alt: 'Writer working on a draft manuscript', credit: 'Unsplash' },
      body: '<p>Working draft — awaiting official comment from the state water quality board prior to editorial review.</p>',
    },
    // 24. DRAFT #2
    {
      title: 'Draft: Voices From the Craft Clusters — Why Handloom Cooperatives Need Direct Digital Tools',
      subtitle: 'Early interview notes from weavers adapting direct-to-buyer storefronts.',
      excerpt: 'Artisan cooperatives are testing shared online catalogues to keep fairer margins.',
      category: byName('Education & Culture'),
      contentType: 'ground-report',
      status: 'draft',
      views: 0,
      readTime: 5,
      author: authorB,
      tags: ['handloom', 'craft', 'draft'],
      featuredImage: { url: PHOTOS.desk, alt: 'Notebook and laptop on an editorial workspace desk', credit: 'Unsplash' },
      body: '<p>Early field notes and interview transcripts being compiled for the upcoming features desk cycle.</p>',
    },
    // 25. IN REVIEW (for Admin Dashboard pipeline chart!)
    {
      title: 'Review: Understanding India’s New Data Protection Rules for Independent Publishers',
      subtitle: 'Copy-edited explainer awaiting final legal and superadmin approval.',
      excerpt: 'A practical compliance checklist explaining what small digital newsrooms need to update in 2026.',
      category: byName('Science & Technology'),
      contentType: 'explainer',
      status: 'review',
      views: 0,
      readTime: 7,
      author: authorB,
      tags: ['privacy', 'data-law', 'media'],
      featuredImage: { url: PHOTOS.crowd, alt: 'Young readers gathered discussing digital rights', credit: 'Unsplash' },
      body: '<p>Submitted for final legal and editorial review before scheduling publication.</p>',
    },
    // 26. SCHEDULED (for Admin Dashboard pipeline chart!)
    {
      title: 'Scheduled: Annual Education Survey Highlights Steady Gains in Rural Reading Fluency',
      subtitle: 'Embargoed briefing scheduled for automatic publication tomorrow morning.',
      excerpt: 'Early-grade reading scores rose measurably across districts that introduced structured phonics kits.',
      category: byName('Education & Culture'),
      contentType: 'news',
      status: 'scheduled',
      scheduledFor: daysFromNow(1),
      views: 0,
      readTime: 4,
      author: authorA,
      tags: ['education', 'survey', 'schools'],
      featuredImage: { url: PHOTOS.classroom, alt: 'Sunlit classroom ready for students', credit: 'Unsplash' },
      body: '<p>Embargoed summary prepared for automated release via the scheduled publishing job.</p>',
    },
  ];

  // Create one by one so pre('save') generates clean unique slugs
  let created = 0;
  for (const data of articlesData) {
    await Article.create(data);
    created++;
  }

  console.log(`Seeded ${created} showcase articles successfully!`);
  const stats = await Article.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  console.log('Status breakdown:', JSON.stringify(stats));
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
