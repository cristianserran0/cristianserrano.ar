/* The assistant's written answers to the questions it offers: the topics
   on the empty assistant (on every page), the two on each case study, and
   "What is Cristian doing now?".

   A suggested question is asked far more often than any other, and its
   answer never changes between visitors, so it is written once here and
   costs none of the free AI allowance. The Worker sends it down the same
   stream as the AI's (worker/this-site.js, `quick`), recorded like any
   answer with the outcome "written"; the browser uses the same text when
   the Worker can't be reached (assistant-site.ts). Anything typed in the
   visitor's own words still goes to the model, except about his education.

   Written to the rules the model is given (worker/this-site.js, SYSTEM):
   third person, only what the pages say, clients are not employers, links
   only to the site's pages and his LinkedIn. When a page's text changes,
   its answers here change with it: nothing checks that they agree.

   Plain JavaScript, because both the Worker and the browser read it. */

export const Q = {
  ai: 'What’s Cristian’s experience with AI?',
  systems: 'What’s Cristian’s experience with design systems?',
  led: 'What’s Cristian’s experience leading teams?',
  now: 'What is Cristian doing now?',
  special: 'What’s special about this one?',
  role: 'What was his role?',
};

const HOME = { title: 'Home', path: '/' };
const JUSTRELATE = { title: 'JustRelate', path: '/work/justrelate-head-of-design/' };
const KINETIC = { title: 'Kinetic Design System', path: '/work/kaia-health-kinetic-design-system/' };
const ACTIVATION = { title: 'Onboarding and activation', path: '/work/kaia-health-activation/' };
const OPENBANK = { title: 'Openbank Design System', path: '/work/openbank-design-system/' };
const SBA = { title: 'Google Small Business Advisors', path: '/work/google-small-business-advisors/' };
const SITE = { title: 'This site', path: '/work/this-site/' };
const TEST = { title: 'Einbürgerungstest simulator', path: '/work/einbuergerungstest/' };
const VIRTSTART = { title: 'Virtstart', path: '/work/focusfreak-virtstart/' };

const lines = (...l) => l.join('\n');

// ---- asked from any page ----
const general = {
  [Q.ai]: { read: [JUSTRELATE, SITE], md: lines(
    'Cristian has designed AI at work and on his own: **JR Coworker** at JustRelate, and the assistant you are using now.',
    '',
    '- **JR Coworker**, at JustRelate: he led its creation. It is an AI agent that does work across the platform, with the same access as the person asking.',
    '- **This site’s assistant**: it stays quiet until asked, knows the page and section you are reading, and answers from the site’s own text. It runs on a free plan and never bills.',
    '- **Designing with an AI pair**: he rebuilt this site with Claude Code as his pair for the code, the checks, and the tests, while he directed the design and made the calls.',
    '',
    'He also lists **AI and conversational patterns** among his UX skills. Coworker’s part is in [JustRelate](/work/justrelate-head-of-design/), and how this assistant is made is in [This site](/work/this-site/).') },

  [Q.systems]: { read: [HOME, KINETIC, OPENBANK], md: lines(
    'Cristian has built design systems from the ground up at **Kaia Health** and for **Openbank**, and rebuilt this site as one.',
    '',
    '| System | For | Years |',
    '|---|---|---|',
    '| Kinetic | Kaia Health | 2021–2023 |',
    '| Openbank Guidelines | Openbank | 2018–2019 |',
    '| This site’s tokens | His portfolio | 2026 |',
    '',
    '- [Kinetic Design System](/work/kaia-health-kinetic-design-system/): teams kept shipping at the same pace after two rounds of layoffs.',
    '- [Openbank Design System](/work/openbank-design-system/), through Globant: from a proof of concept on buttons to a system the bank bought.',
    '- [This site](/work/this-site/): one source for every value, enforced by a build check.') },

  [Q.led]: { read: [HOME, JUSTRELATE, KINETIC], md: lines(
    'Cristian has built and led design teams at **JustRelate** and **Kaia Health**, and led a design system team for **Openbank** through Globant.',
    '',
    '- **JustRelate**, Head of Design since December 2024: he built and led the design team, up to **8 designers** at its peak (11 people over his tenure), reporting directly to the CEO.',
    '- **Kaia Health**, 2021–2024: he led the Kinetic Design System with a senior designer and four developers, then moved into a lead role over three product designers, a brand designer, and a marketing designer, looking after rituals, tools, and hiring.',
    '- **Openbank**, through Globant, 2018–2019: he led a team of developers, designers, and analysts building the Openbank Guidelines design system.',
    '',
    'The JustRelate part is told in [JustRelate](/work/justrelate-head-of-design/), and the Kaia Health part in [Kinetic Design System](/work/kaia-health-kinetic-design-system/); the rest is in his [CV](/).') },

  [Q.now]: { read: [HOME, JUSTRELATE], md: lines(
    'Cristian is **Head of Design at JustRelate**, in Munich, since December 2024, and is **looking for his next role**.',
    '',
    'At JustRelate he:',
    '',
    '- **Built and led the design team**, up to 8 designers at its peak, reporting directly to the CEO.',
    '- **Envisioned JustRelate as one platform** around JR Home, to unify the whole product offering: 8+ products from 5 companies.',
    '- **Led JR Coworker**, an AI agent that does work across the platform.',
    '',
    'The whole story is in [JustRelate](/work/justrelate-head-of-design/).',
    '',
    'He can start soon: his notice period is **two weeks**, and his German work permit is valid until late 2028. The quickest way to reach him is [LinkedIn](https://www.linkedin.com/in/cristianserrano).') },
};

// ---- asked on a case study: what is special about it, and his role ----
const pieces = {
  [JUSTRELATE.path]: { page: JUSTRELATE,
    special: lines(
      'It is the story of separate products, from different companies, becoming one platform.',
      '',
      '- **The problem**: six websites, separate ways to get in touch and log in, and four levels of names between the company and what it sold.',
      '- **Names people understand**: products named after what they help you do, all under JustRelate’s mark. Scrivito became JustRelate Web Builder, for example.',
      '- **One way in**: one website, one login, and one place to work, Home. People manage their work there, and make things in builders.',
      '- **Coworker**: the AI layer for the platform, which does the work beside the person asking, with the same levels of access.',
      '',
      'The approach held when etracker joined later: it became JustRelate Analytics, under the same rules.'),
    role: lines(
      'Cristian is **Head of Design** at JustRelate, since December 2024.',
      '',
      '- **Team**: up to 8 designers, who had been working apart',
      '- **Reporting to**: the CEO',
      '- **Platform**: web',
      '',
      'His job was to envision how to tie the products together, and to help the company go from a house of brands to a branded house. Design went first: one Figma organisation, one design system, a weekly sync, and a new structure for the team.') },

  [KINETIC.path]: { page: KINETIC,
    special: lines(
      'Kinetic gave value while it was still being built, and that is what kept Kaia’s teams at their pace through two rounds of layoffs.',
      '',
      '- **Foundations first**: instead of finishing the system and migrating everything at once, colour and type moved first, so the product looked close to the new one right away.',
      '- **One source of truth**: semantic tokens synced from Figma to a GitHub repository, and from there to iOS, Android, and web.',
      '- **The first component paid for the rest**: buttons took about six months, most of it spent on the pipeline, the libraries, and the workflow every later component reused.',
      '',
      'What came of it:',
      '',
      '- **100%** of foundations and semantic tokens shared by design and code, in light and dark themes',
      '- **The 20%** of components that covered 80% of the product’s needs',
      '- **About 60%** more productive teams, by Kaia’s estimate from Jira tickets and burndown charts'),
    role: lines(
      'Cristian started the Kinetic Design System and led it.',
      '',
      '- **Role**: Product Designer, Design System Manager, and Design Operations Lead',
      '- **Team**: a senior designer and four developers, two on iOS and two on Android',
      '- **Reporting to**: Glenn Garriock, Chief Design Officer',
      '- **Time on it**: 2 years, on web, iOS, and Android',
      '',
      'He was responsible for the system’s direction, its libraries and documentation, and design quality across the product. Alongside it he ran Design Operations, and later led three product designers, a brand designer, and a marketing designer.',
      '',
      '> “Cristian’s expertise in design systems and strategic thinking has been instrumental in advancing our product development efforts.”',
      '>',
      '> Glenn Garriock, Chief Design Officer at Kaia Health') },

  [ACTIVATION.path]: { page: ACTIVATION,
    special: lines(
      'It is the story of a first attempt that made things worse, and of what taking it apart taught him.',
      '',
      '1. **The problem**: about 98% of members finished onboarding, but 40% never did a first activity, which is when most of Kaia’s contracts are paid.',
      '2. **A first attempt**: four screens added after onboarding. Activation went down by about 20%, and the change was rolled back.',
      '3. **What it really was**: “I don’t have time” meant people didn’t see enough value in the therapy. A value problem, not a time problem.',
      '4. **Zooming out**: he redesigned the whole way in, from landing page to first session, in both markets, so the value shows at every step.',
      '',
      '**Activation rose by 25%**, with one journey that works in every market. The figures in this case study are approximate.'),
    role: lines(
      'Cristian was the **designer on Kaia’s Growth team**.',
      '',
      '- **Role**: Product Designer, Growth',
      '- **Scope**: everything between the website and the therapy: landing pages, eligibility, sign-up, download, log-in, and onboarding',
      '- **Markets**: the US, where Kaia is an employee benefit, and Germany, where it is prescribed',
      '- **Platforms**: iOS, Android, and web',
      '',
      'For the second iteration he partnered with Kaia’s brand and marketing designers, so the websites were part of the journey too.',
      '',
      'He names his own lesson from the first attempt: he had a feeling it wasn’t the right approach, but didn’t zoom out enough or make the case for it well.') },

  [SBA.path]: { page: SBA,
    special: lines(
      'Cristian was the only designer assigned to it full time, and the job grew from UX and UI into shaping the product itself, value proposition included.',
      '',
      '- **Two problems**: merchants had to visit a different help desk for each Google service, and small business owners assumed Google’s services were only for large brands.',
      '- **Four things designed**: the landing page, the booking tool, the merchant panel, and a management tool for team leaders and admins.',
      '- **A finding that changed the flow**: testing showed that picking a date and time was the critical step, so it moved to the start and stayed public, with the rest behind sign-in.',
      '',
      'It launched as an MVP in the second quarter of 2020, with a second iteration in the third.'),
    role: lines(
      'Cristian worked with Google through Globant, as the **only designer assigned full time**.',
      '',
      '- **Role**: Product Designer',
      '- **Team**: 12 people across 4 time zones, from Globant and from Google',
      '- **Time on it**: 8 months, on web',
      '',
      'Beyond the design itself, he:',
      '',
      '- Ran a 90-minute service blueprint workshop with the whole team, to clear assumptions early',
      '- Laid out the first roadmap, with features prioritized by user',
      '- Wrote the first content drafts for the landing page and the tools, and made the case for a UX writer from Google, who joined later',
      '- Produced some of the animations') },

  [OPENBANK.path]: { page: OPENBANK,
    special: lines(
      'It began as Cristian’s own initiative, with a proof of concept, and ended as a system the bank bought.',
      '',
      '1. **A proof of concept**: an audit of the buttons already in production showed how far they had drifted. The fix started with documentation that everyone could read, not only designers.',
      '2. **Buy-in**: engineers and designers backed it first, then the account’s management, and he got a team to build it.',
      '3. **Ambassadors**: designers rotated into the team and back to their own, taking the system with them.',
      '',
      'What came of it:',
      '',
      '- Openbank’s design team grew **from a couple of designers to tens** in a matter of months',
      '- It paved the way into Germany, the Netherlands, Portugal, and Argentina',
      '- The bank **bought the system** and took ownership of it'),
    role: lines(
      'Cristian led the design system, working with Openbank through Globant.',
      '',
      '- **Role**: Product Designer and Design System Lead',
      '- **Team**: 15 people, among them a project manager, two business analysts, three tech leads, and six developers for Android, iOS, and web',
      '- **Time on it**: 1 year and 7 months, on web, iOS, and Android',
      '',
      'Early on he owned the whole process of taking an element into the system: discovery, ideation, validation, execution, documentation, and publishing. Once the process was polished he handed audits, library work, and documentation to other designers, and kept ideation and validation.',
      '',
      'It later led him to start a Design System Initiative inside Globant and to mentor other senior designers.') },

  [TEST.path]: { page: TEST,
    special: lines(
      'It has every question of the official catalogue for the German citizenship test, and it treats **practising** and **the exam** as two different things.',
      '',
      '- **Practice**: in German, with the English under each question at a switch. The questions you get wrong come back.',
      '- **The exam**: 33 questions in 60 minutes, as in the real test. No tutor, and no result until you hand it in.',
      '- **The tutor**: this site’s assistant, adapted. It explains an answer once you have given yours, and only gives a hint before.'),
    role: lines(
      'Cristian **designed and built it**, with Claude Code as his pair for the code, to practise for the test himself. It is a side project from 2026, and free to use: the link is at the top of [its page](/work/einbuergerungstest/).') },

  [SITE.path]: { page: SITE,
    special: lines(
      'It is the piece you are looking at: everything it describes is running on this page.',
      '',
      '- **One source for every value**: every colour, text style, space, shadow, and duration lives in one folder of tokens, and a build check fails if a value is typed anywhere else.',
      '- **Checked by a browser, not by eye**: every text colour is measured against the surfaces it sits on, in light and dark, every time the colours change.',
      '- **An assistant that stays quiet until asked**: it knows the page and section you are reading, and answers from the site’s own text on a free plan that never bills.',
      '- **Designed with an AI pair**: Cristian directed the design and made the calls; Claude Code was his pair for the code, the checks, and the tests.'),
    role: lines(
      'Cristian did the **design and the front-end**, with Claude Code as his pair.',
      '',
      '- **His part**: he directed the design and made the calls',
      '- **Claude Code’s part**: the code, the checks, and the tests',
      '- **Year**: 2026, on web',
      '',
      'How he works lives in one file that Claude reads at the start of every session, the brief he would give a new teammate:',
      '',
      '1. Push back like a senior.',
      '2. Give an opinion first.',
      '3. Report measurements, and leave the feel to him.',
      '4. Check in a browser before saying something works.') },

  [VIRTSTART.path]: { page: VIRTSTART,
    special: lines(
      'Virtstart was Cristian’s **first product design project**: a virtual assistant platform by the startup FocusFreak, which he worked on from the service’s conception.',
      '',
      '- **What he designed**: the usability, the user flows, the mockups, and the prototypes from low to high fidelity, plus the landing page and the web app’s interface.',
      '- **Where it led**: he ended up leading the rest of the project, supervising the web app’s development, the MVP, and beta testing with real users.',
      '',
      'The full case study is still in progress.'),
    role: lines(
      'Cristian was the **Product Designer**, working with FocusFreak as a freelancer.',
      '',
      '- **Time on it**: 12 months, 2014 to 2015, on web',
      '- **From the start**: he worked with the client since the service’s conception',
      '- **By the end**: he was leading the project, supervising development, the MVP, and beta testing with real users',
      '',
      '> “He has a clear understanding of the client’s needs and knows how to communicate clearly.”',
      '>',
      '> Hugo Barrera, the engineer he worked with at FocusFreak') },
};

const same = (a, b) => a.trim().replace(/[’‘]/g, "'").toLowerCase() === b.replace(/[’‘]/g, "'").toLowerCase();
const slash = (p) => String(p || '').replace(/\/?$/, '/');

/* His education, asked in the visitor's own words: often asked, always the same,
   and all of it on the CV. Not a job description, nor "take me to his education". */
const CONTACT = '[LinkedIn](https://www.linkedin.com/in/cristianserrano)';
const EDUCATION = {
  en: `He studied **Visual Communication Design** at Universidad Nacional de La Plata, from 2006 to 2013, and was a teaching assistant there. From 2020 to 2021 he studied **UX/UI Design** at Acámica. With that come 17+ years of experience in product design, design systems, and design operations.\n\nFor anything more about it, ask him on ${CONTACT} or at cristianserrano@outlook.com.`,
  de: `Er hat **Visual Communication Design** an der Universidad Nacional de La Plata studiert, von 2006 bis 2013, und war dort auch Tutor. Von 2020 bis 2021 hat er **UX/UI Design** bei Acámica gelernt. Dazu kommen über 17 Jahre Erfahrung in Produktdesign, Designsystemen und Design Operations.\n\nFür alles Weitere dazu ist er auf ${CONTACT} oder unter cristianserrano@outlook.com erreichbar.`,
  es: `Estudió **Diseño en Comunicación Visual** en la Universidad Nacional de La Plata, de 2006 a 2013, donde también fue ayudante de cátedra. De 2020 a 2021 estudió **UX/UI Design** en Acámica. A eso se suman más de 17 años de experiencia en diseño de producto, sistemas de diseño y design operations.\n\nPara cualquier otra cosa sobre esto, puedes escribirle en ${CONTACT} o a cristianserrano@outlook.com.`,
};
const STUDIES = {
  de: /(?:hochschul|universität|studium|studiert|abschluss|ausbildung|bachelor|diplom)/i,
  es: /(?:universitari|título|licenciad|licenciatura|qué estudió|dónde estudió|sus estudios|graduó|graduad[oa]|formación|carrera)/i,
  en: /\b(?:degree|graduat\w*|bachelor\w*|master[’']?s|diploma|university|college|education\w*|alma mater|(?:he|cristian) stud(?:y|ied)|his studies)\b/i,
};
const GERMAN = /\b(?:hat|ist|er|seine?|was|wo|welche\w*|einen?|und)\b/i, SPANISH = /[¿áéíóúñ]|\b(?:tiene|es|qué|dónde|cuál|su|sus|un|una)\b/i;
const MOVE = /\b(?:take|bring|show|go to (?:his|the)|scroll|zeig\w*|bring\w*|muéstra\w*|llév\w*)\b|\bwhere(?:[’']s| is)\b/i;
// "Did he finish it?", right after that answer
const FOLLOWS = /\b(?:finish\w*|complet\w*|end(?:ed)?|title|abgeschlossen|beendet|fertig|terminó|completó|recibió)\b/i;
function education(question, before) {
  const q = question.trim();
  if (q.length > 160 || q.includes('\n') || MOVE.test(q)) return null;
  const lang = GERMAN.test(q) && STUDIES.de.test(q) ? 'de' : SPANISH.test(q) && STUDIES.es.test(q) ? 'es' : STUDIES.en.test(q) ? 'en'
    : FOLLOWS.test(q) ? Object.keys(EDUCATION).find((l) => String(before).startsWith(EDUCATION[l].slice(0, 40))) : '';
  return lang ? { md: EDUCATION[lang], read: [HOME], suggestions: [Q.systems, Q.led, Q.now] } : null;
}

/** The written answer to a suggested question asked on `path`, or null:
    { md, read: [{ title, path }], suggestions }. A link to the page the
    visitor is on becomes its plain name. */
export function written(question, path, before = '') {
  const here = slash(path);
  let found = null;
  const piece = pieces[here];
  if (piece && same(question, Q.special)) found = { md: piece.special, read: [piece.page], suggestions: [Q.role, Q.now] };
  else if (piece && same(question, Q.role)) found = { md: piece.role, read: [piece.page], suggestions: [Q.special, Q.now] };
  else {
    const q = Object.keys(general).find((k) => same(question, k));
    if (q) found = { ...general[q], suggestions: [Q.ai, Q.systems, Q.led, Q.now].filter((s) => s !== q) };
  }
  if (!found) return education(question, before);
  const md = found.md.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, text, href) => (href.startsWith('/') && slash(href) === here ? text : all));
  return { md, read: found.read, suggestions: found.suggestions };
}

/** Every written answer, as specimens for /assistant-patterns/: the
    question, where it is asked, and the answer as the visitor gets it. */
export function all() {
  const one = (where, question, path) => { const a = written(question, path); return { where, question, answer: a.md, read: a.read, suggestions: a.suggestions }; };
  return [
    ...Object.keys(general).map((q) => one('Any page', q, '/about/')),
    ...Object.values(pieces).flatMap((p) => [one(p.page.title, Q.special, p.page.path), one(p.page.title, Q.role, p.page.path)]),
  ];
}
