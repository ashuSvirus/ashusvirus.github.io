// Single source for the site's content. Every fact here comes from the resume
// (em_prep/resume/resume.md) or the LinkedIn export, with conflicts settled by the owner.

export const person = {
  name: 'Ashutosh Mittal',
  role: 'Architect at Amagi · Engineering Management',
  location: 'Bengaluru',
  email: 'ashutoshmittal1995@gmail.com',
  links: [
    {label: 'LinkedIn', href: 'https://www.linkedin.com/in/ashusvirus/'},
    {label: 'GitHub', href: 'https://github.com/ashuSvirus'},
    {label: 'X', href: 'https://x.com/ashuSvirus'},
  ],
};

export const now = 'Currently architecting agentic, Video-LLM products for media.';

// The scroll story beside the system canvas. One entry per scene (scene 0 is the intro).
// Numbers stay inside the sentence; every fact is from the resume. No absolute cost figures:
// the owner treats company costs as confidential, so only relative changes appear.
type Part = {text: string} | {num: string};
export const story: {kicker?: string; title?: string; body?: Part[]; result?: Part[]}[] = [
  {kicker: 'Selected work · Amagi', title: 'Live Events Service', body: [{text: 'Owned the architecture and delivery of this mission‑critical service.'}]},
  {body: [{text: 'Led a cross‑team redesign around on‑demand infrastructure: capacity starts when an event goes live and stops when it ends.'}],
    result: [{text: 'Cloud cost down about '}, {num: '80%'}, {text: '.'}]},
  {title: 'AI Verticalisation', body: [{text: 'Built the service that turns landscape video into vertical formats for social media.'}]},
  {result: [{text: 'Shipped at '}, {num: '6×'}, {text: ' lower latency than the company standard, and cut unit cost by more than two‑thirds.'}]},
  {kicker: 'Leadership', title: 'The team', body: [{text: 'Grew the team from '}, {num: '4'}, {text: ' to '}, {num: '11'}, {text: ' across three core products. Brought in observability and streamlined support, cutting weekly tickets from '}, {num: '30'}, {text: ' to under '}, {num: '5'}, {text: '.'}]},
  {kicker: 'Earlier · Kuvera', title: 'Global search', body: [{text: 'Built Kuvera’s global search from scratch on Elasticsearch.'}],
    result: [{text: 'Average search time down '}, {num: '60%'}, {text: '.'}]},
  // from the owner, not the resume: the system behind the Insights section on Kuvera's fund pages
  {title: 'Insights', body: [{text: 'Built the Insights system: short, data‑driven notes on every fund and portfolio, such as how a fund ranks against its peers.'}]},
];

// Selected work, in short form (used for the meta description and the case-study pages to come).
export const work = [
  {
    title: 'AI Verticalisation',
    summary: 'Built the service that reframes landscape video for social media.',
    result: [
      {text: 'Shipped at '},
      {num: '6×'},
      {text: ' lower latency than the company standard, and cut unit cost by more than two‑thirds.'},
    ],
  },
  {
    title: 'Live Events Service',
    summary: 'Led the cross-team redesign of this mission-critical service around on‑demand infrastructure.',
    result: [
      {text: 'Cloud cost down about '},
      {num: '80%'},
      {text: '.'},
    ],
  },
];

// One highlight per company, from the resume; Kuvera's Insights system is from the owner directly.
export const experience = [
  {years: '2022 – now', org: 'Amagi', role: 'Architect, previously Engineering Manager',
    note: 'Also a Cost‑Control API and a sub‑second Live Management Engine.'},
  {years: '2021 – 22', org: 'Zoomcar', role: 'Team Lead, previously Senior Software Engineer',
    note: 'Billing and payments platform, 20k invoices a day.'},
  {years: '2019 – 21', org: 'Kuvera', role: 'Technical Lead, previously Senior Software Engineer',
    note: 'Global search on Elasticsearch, and the Insights system.'},
  {years: '2018 – 19', org: 'Innoplexus', role: 'Senior Software Developer',
    note: 'One data layer over Elasticsearch, ArangoDB and MongoDB.'},
  {years: '2016 – 18', org: 'IoTrek Technology', role: 'Founding Engineer',
    note: 'Built the first AWS platform; led a team of 6.'},
];

export const writing = [
  // paths are posts on this site (their old Jekyll URLs)
  {title: 'dropmock', note: 'Mock servers from OpenAPI specs', year: '2026', href: '/open-source/openapi/tooling/2026/12/16/dropmock-open-source.html'},
  {title: 'PR Merger', note: 'Chrome extension for squash merges', year: '2025', href: '/github/2025/12/23/pr-merger-github.html'},
  {title: 'Mitigating MySQL downtime for big migrations', note: 'Essay', year: '2022', href: '/mysql/downtime/percona/2022/01/28/mitigating-mysql-downtime.html'},
];

export const education = 'B.Tech, IIT Roorkee, 2012–16.';

