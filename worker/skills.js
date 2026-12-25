/* This site's skills: how to do one task well, each a SKILL.md in
   worker/skills/ (the Agent Skills format). Written once, and offered twice:
   to this site's assistant (assistant/server/skills.js), in code, and to
   other AI tools by the MCP server (worker/mcp.js).

   What only the assistant needs is here: when a question is for a skill,
   the form of its answer, and the assistant's own words around it. */
import CHECK_FIT from './skills/check-fit/SKILL.md';
import { skill } from 'assistant/server/skills.js';
import * as site from './site.js';

// "Would he fit this role?": he, a word for fitting, and a word for a job, in
// that order and near each other, so "how did design fit his role at Kaia?"
// is not one. Or the job description itself: long, and with at least three
// of the headings and phrases they are made of. (English, German, Spanish.)
const ASKED = /\b(he|him|cristian|er|ihn|él)\b[^.?!\n]{0,40}\b(fits?|match(es)?|suits?|suitable|suited|qualif\w+|right|good|passt|geeignet|encaja\w*|cumple)\b[^.?!\n]{0,60}\b(role|job|position|vacancy|opening|(your|our) team|stelle|rolle|puesto|vacante|rol)\b|\b(passt|encaja) (er|cristian|él)(?!\p{L})[^.?!\n]{0,40}\b(stelle|rolle|position|puesto|vacante|rol)\b/iu;
const POSTING = [
  /responsibilit|what you.ll (do|be doing)|your (role|mission|impact)|\bduties\b|aufgaben|responsabilidad/i,
  /requirement|qualification|what you.ll bring|who you are|must.have|about you|anforderung|dein profil|ihr profil|requisitos/i,
  /nice.to.have|bonus points|preferred|\ba plus\b|von vorteil|wünschenswert|deseable|se valora/i,
  /we.re looking for|we are looking for|we.re hiring|we are hiring|join (us|our)|wir suchen|buscamos/i,
  /years? of|\d\+? years|jahre|años/i,
  /about (us|the (role|job|team|company))|our team|über uns|sobre nosotros/i,
  /benefits|salary|equal opportunit|full.time|apply|gehalt|bewerb|salario|beneficios/i,
];
// The verdict once more, about the role already checked ("so is he a good
// fit?", "should we interview him?"), and nothing else in the question: another
// role, or one part of this one, is a question of its own.
const AGAIN = /^\W*(?:(?:so|ok(?:ay)?|then|and|but|overall|in short|also|und|dann|y|entonces)\b[\s,]*)*(?:(?:is|would|does|do you think|could)\b[^.?!\n]{0,25}\b(?:he|cristian)\b[^.?!\n]{0,20}\b(?:fits?|match|candidate|suitable|qualified|right)|should (?:i|we)\b[^.?!\n]{0,20}\b(?:him|cristian)|passt (?:er|cristian)\b(?: gut)?|ist (?:er|cristian)\b[^.?!\n]{0,25}(?:geeignet|kandidat)|(?:él |cristian )?(?:encaja|es (?:un )?buen candidato))(?:\s+(?:or not|then|overall|(?:for|zu|für|en|para|to) (?:this|the|that|our|it|us|die|diese|der|este|el)(?: (?:role|job|position|team|stelle|rolle|puesto|rol))?|(?:this|the|that|our) (?:role|job|position)))*\s*[?!.]*\s*$/iu;
// Ads with headings of their own ("What we'd love you to do", "We'd love to meet
// you if") have none of those. These are looser, so it takes more of them.
const LOOSE = [
  /\bthe role\b|in this role|what (?:we.d|you.d|you.ll|you will)\b|you will\b|your day|du wirst|deine rolle/i,
  /love to (?:meet|hear)|you have\b|you bring\b|you.ve\b|what you (?:bring|need|have)|ideal candidate|du (?:hast|bringst)|tienes/i,
  /\bthe team\b|\bour (?:designers|company|mission|customers)\b|\bas an? [^.\n]{0,40}(?:designer|lead|manager|director|head)\b|das team|el equipo/i,
  /experience (?:in|with|of|as|leading|working)|track record|proven|erfahrung|experiencia/i,
  /our offer|we offer|perks|discount|\bhybrid\b|\bremote\b|relocation|vacation|holidays|wir bieten|ofrecemos/i,
  /\b(?:senior|staff|principal|lead|head of|director)\b[^.\n]{0,40}\b(?:design\w*|ux|product)\b/i,
];
const signs = (list, q) => list.filter((p) => p.test(q)).length;
// Only the list, pasted without the rest of the ad: its heading, and three lines or more under it.
const LISTED = /^\W*(?:requirements?|qualifications?|must.haves?|what you.ll bring|what you bring|who you are|anforderungen|dein profil|ihr profil|requisitos)\W*\n(?:\s*(?:[-•*–]|\d+[.)])\s*\S.*(?:\n|$)){3}/im;
export const forFit = (q) => ASKED.test(q) || LISTED.test(q) || (q.length > 300 && (signs(POSTING, q) >= 3 || signs(LOOSE, q) >= 4));

// The CV (Home), whole, is evidence for any role; the search adds the rest.
const home = site.read('/');
const cv = home.sections.map((s) => ({
  title: s.heading === 'intro' ? 'His CV' : `His CV: ${s.heading}`, text: s.text,
  path: '/', at: s.heading === 'intro' ? '/' : `/#${site.slug(s.heading)}`, page: 'CV',
}));
// and the summary's facts: his notice period and work permit are on no page
const summary = { ...site.facts, path: '/llms.txt' };

const talk = (before, or) => `${before} [LinkedIn](https://www.linkedin.com/in/cristianserrano) ${or} cristianserrano@outlook.com.`;

// Job ads' words, and the site's that answer them. One way only: "health"
// answers "healthcare"; English does not answer "German".
const alike = {
  customer: ['consumer', 'b2c', 'merchant', 'client'], consumer: ['b2c'], b2c: ['consumer'], cx: ['customer', 'consumer', 'b2c', 'ux'],
  cross: ['multidisciplinary', 'engineer', 'developer', 'analyst'], partner: ['collaborated', 'client', 'stakeholder'], collaboration: ['worked', 'team'],
  ai: ['assistant', 'coworker', 'conversational'], ml: ['ai'], llm: ['ai', 'claude'], agent: ['ai', 'assistant', 'coworker'], agentic: ['ai', 'assistant', 'coworker'], chatbot: ['assistant'], conversational: ['assistant'],
  healthcare: ['health'], medical: ['health', 'therapy'], medtech: ['health'], clinical: ['therapy', 'health'], wellness: ['health'],
  lead: ['led', 'head', 'manage'], leadership: ['led', 'head', 'lead'], leader: ['led', 'head'], manage: ['led', 'lead', 'head'], head: ['led', 'lead'], director: ['head'], principal: ['head', 'lead'], senior: ['head', 'lead'],
  hire: ['hired', 'hiring'], recruit: ['hiring', 'hired'], coach: ['mentor'], mentor: ['teach'], grow: ['built', 'hiring'], people: ['team', 'designer'], build: ['built', 'creation'], built: ['build', 'creation'],
  ux: ['design', 'designer'], ui: ['design', 'designer'], uiux: ['design'], designer: ['design'], craft: ['visual', 'design'],
  language: ['english', 'german', 'spanish'], university: ['universidad'],
  mobile: ['ios', 'android'], native: ['ios', 'android'], app: ['ios', 'android'], crossplatform: ['ios', 'web'],
  engineer: ['developer', 'engineering'], functional: ['multidisciplinary', 'engineer', 'developer', 'team'], stakeholder: ['ceo', 'executive', 'team'], executive: ['ceo'],
  frontend: ['react', 'css', 'html', 'front'], coding: ['react', 'css', 'code'], code: ['react', 'css', 'html'], library: ['component', 'system'], component: ['system'],
  enterprise: ['b2b', 'saas'], startup: ['start'], fintech: ['bank', 'santander'], finance: ['bank'], banking: ['bank'], media: ['streaming'], insurance: ['insurtech'],
  strategy: ['vision', 'envisioned'], vision: ['envisioned'], growth: ['activation', 'onboarding'], research: ['interview', 'usability', 'testing'], metric: ['activation', 'analytics'], data: ['analytics', 'metric', 'dashboard'],
  impact: ['activation', 'productive', 'revenue'], measurable: ['activation', 'productive', 'revenue'], outcome: ['activation', 'productive', 'revenue'], result: ['activation', 'productive', 'revenue'], kpi: ['activation', 'revenue'], conversion: ['activation', 'funnel'], retention: ['activation'],
  experimentation: ['tests'], experiment: ['tests'], complex: ['data', 'dashboard'], regulated: ['diga', 'prescription'], workflow: ['tooling'], ambiguity: ['mvp'], motion: ['animation'],
  business: ['executive', 'ceo', 'revenue'],
  brand: ['branding', 'identity'], branding: ['brand', 'identity'], guideline: ['branding', 'documentation'], marketing: ['branding', 'campaign'],
  prototype: ['prototyping'], prototyping: ['prototype'], enablement: ['workflow', 'workshop', 'mentor'], enable: ['workflow', 'workshop'], facilitate: ['workshop'], facilitation: ['workshop'], training: ['workshop', 'mentor'],
  accessibility: ['accessible', 'wcag'], a11y: ['accessibility', 'accessible'], wcag: ['accessibility', 'accessible'], visa: ['permit'], authorized: ['permit'], authorization: ['permit'], eligible: ['permit'], availability: ['notice'], start: ['notice'],
};
/* What he is known not to have, from his CV: his languages are Spanish, English,
   and German at B1; he led up to 8 designers at a time; he has 17+ years; no
   car or device interfaces, XR, or 3D for the web; and he has not run operations,
   other than design operations.
   A known gap counts nothing. What the site only doesn't mention is a question
   for him, and counts half (Cristian, 2026-12-25). Another known gap goes here. */
const OTHERS = /\b(?:french|italian|portuguese|dutch|swedish|danish|norwegian|finnish|polish|czech|slovak|hungarian|romanian|bulgarian|greek|turkish|russian|ukrainian|arabic|hebrew|hindi|urdu|chinese|mandarin|cantonese|japanese|korean|thai|vietnamese|indonesian|französisch|italienisch|niederländisch|polnisch|türkisch|francés|italiano|portugués|holandés)\b/i;
const HIS = /\b(?:english|spanish|englisch|spanisch|inglés|español)\b/i, GERMAN = /\b(?:german|deutsch\w*|alemán)\b/i;
const SPOKEN = /\b(?:fluen\w*|speak\w*|spoken|native|language|proficien\w*|[abc][12]|fließend\w*|sprach\w*|nativo|fluido|idioma)\b/i;
const HIGH = /\b(?:fluen\w*|native|proficien\w*|advanced|business|b2|c1|c2|fließend\w*|verhandlungssicher\w*|muttersprach\w*|nativo|fluido|avanzado)\b/i;
const LEADS = /\b(?:lead\w*|led|manag\w*|head|direct\w*|grow\w*|leit\w*|führ\w*|lider\w*|dirig\w*)\b/i;
const most = (text, re) => Math.max(0, ...[...text.matchAll(re)].map((m) => Number(m[1])));
export function lacks(item, line = '') {
  const only = !HIS.test(item);   // "English or French" is met by one of them
  if (only && OTHERS.test(item) && !GERMAN.test(item) && (SPOKEN.test(item) || /^(?!polish)\p{L}+$/iu.test(item))) return true;   // ("visual polish" is no language)
  if (only && GERMAN.test(item) && HIGH.test(item) && !/\bb1\b/i.test(item)) return true;
  // interfaces he has never designed for (his answer, 2026-12-25)
  if (/\b(?:HMI|infotainment|in-?car|augmented reality|virtual reality|mixed reality|webgl|three\.?js|embedded (?:UI|interfaces?|devices?|systems?)|3D (?:for the )?(?:web|interfaces?))\b/i.test(item) || /\b(?:AR|VR|XR|MR)\b/.test(item)) return true;
  // running operations is not his work; design operations is
  if (!/\bdesign\s*-?op(?:s|erations)\b|\bmarketplace\b/i.test(item)
    && /\b(?:business|sales|revenue|supply.chain|logistics|warehouse|retail|finance|financial) operations\b|\boperations (?:manag\w*|director|lead)\b/i.test(item)) return true;
  // the model shortens "lead a team of 50 designers" to "leading a team"
  // (not "building and leading a team", which he did: another line of the same ad)
  const team = [item, /\b(?:buil[dt]\w*|grow\w*|grew|hir\w*|mentor\w*|aufbau\w*|aufgebaut)\b/i.test(item) ? '' : line].some((t) => LEADS.test(t) && most(t, /(?<![\d.,])(\d{1,4})\+?\s+(?:\p{L}+\s+){0,2}(?:designers?|people|reports|designer:innen|personas|diseñadores)\b/giu) >= 16);
  return (LEADS.test(item) && team) || most(item, /(?<![\d.,])(\d{1,2})\+?\s+(?:years|jahre|años)/gi) >= 20;
}
/* What he has done in part, in his own words (2026-12-25): close at most. */
const PARTLY = [
  [/\b(?:react|typescript|vue|angular|front-?end (?:development|code|coding|implementation|skills))\b/i, /\b(?:design systems?|component|storybook|claude|cursor|AI)\b/i],
  [/\b(?:product analytics|analytics tools?|data analysis|SQL)\b/i, null],
  [/\bmotion (?:design|graphics)\b|\banimations?\b/i, null],
  [/\be-?commerce\b/i, /\b(?:consumer|B2C)\b/i],
  // he designed a marketplace (Orion Wi-Fi), and has not run one
  [/\bmarketplace\b.*\boperations?\b|\boperations?\b.*\bmarketplace\b/i, null],
];
export const partly = (item) => PARTLY.some(([is, unless]) => is.test(item) && !(unless && unless.test(item)));
/* "Degree or equivalent working experience": most ads that name a degree say so,
   and his years meet it in full (Cristian, 2026-12-25). */
const DEGREE = /\b(?:degree|bachelor\w*|master[’']?s|diploma|(?:higher|formal|university) education|studium|hochschul\w*|abschluss|ausbildung|licenciatura|título|grado)\b/iu;
const EQUIVALENT = /\b(?:equivalent|comparable|equal|similar|relevant|practical|work(?:ing)?|professional)\b[^.;\n]{0,40}\bexperience\b|\bor (?:an? )?(?:equivalent|comparable)\b|\b(?:vergleichbar\w*|gleichwertig\w*|entsprechend\w*)\b|\bexperiencia (?:\p{L}+ )?equivalente\b|\bo equivalente\b/iu;
const YEARS = {
  en: 'He has 17+ years of experience in product design, design systems, and design operations, and studied Visual Communication Design.',
  de: 'Er hat über 17 Jahre Erfahrung in Produktdesign, Designsystemen und Design Operations und hat Visual Communication Design studiert.',
  es: 'Tiene más de 17 años de experiencia en diseño de producto, sistemas de diseño y design operations, y estudió Diseño en Comunicación Visual.',
};
// Branding, said in the summary and in no case study: the model often found a weaker line first.
const BRAND = /\bbrand(?:ing|s)?\b|\bvisual identit\w*|\bcorporate (?:design|identity)\b|\bmarkenrichtlinien\b|\bidentidad (?:visual|de marca)\b/i;
const NOT_BRAND = /\b(?:illustrat\w*|packaging|print\w*|photo\w*|3D|video\w*|strateg\w*|campaigns?|awareness|manager|managing|management|employer brand\w*)\b/i;
const BRANDED = {
  en: 'At JustRelate he worked on the new branding, its marketing applications, and the website redesign based on it. As a freelancer, for 8 years, he worked mostly on branding and identity.',
  de: 'Bei JustRelate hat er am neuen Branding, dessen Marketinganwendungen und dem darauf basierenden Redesign der Website gearbeitet. Als Freelancer hat er 8 Jahre lang vor allem Branding und Identität gestaltet.',
  es: 'En JustRelate trabajó en el nuevo branding, sus aplicaciones de marketing y el rediseño del sitio web basado en él. Como freelance, durante 8 años, trabajó sobre todo en branding e identidad.',
};
export function meets(item, line = '', lang = 'en') {
  if (BRAND.test(item) && !NOT_BRAND.test(item)) return { text: BRANDED[lang] || BRANDED.en, page: 'Summary', path: '/llms.txt' };
  const asked = [item, line].some((t) => DEGREE.test(t) && EQUIVALENT.test(t) && /\b(?:or|oder|o)\b/i.test(t));
  return DEGREE.test(item) && asked ? { text: YEARS[lang] || YEARS.en, page: 'CV', path: '/' } : null;
}
export const checkFit = skill(CHECK_FIT, {
  title: 'Check the fit',
  // for the MCP server's prompt: what the person has to give
  input: { name: 'job_description', description: 'The job description, pasted as text' },
  when: forFit,
  answer: 'evidence',
  facts: [...cv, summary],
  alike,
  // Character is not a requirement anyone can show on a site, and the model
  // lists it in spite of the skill's first step.
  leave: /\b(?:empath\w*|passionate|passion|proactive|self.?starter|self.?motivated|team player|curious|curiosity|humble|humility|positive attitude|can.do|hands.on mentality|detail.oriented|attention to detail|enthusias\w*|resilien\w*|ambitious)\b/i,
  lacks,
  meets,
  partly,
  again: (q) => AGAIN.test(q.trim()),
  // Clients of Globant, his employer: he worked with them, never at or for them.
  tidy: (text) => text.replace(/\b(?:at|(?<=\bwork(?:ed|ing)? )for) (?=(?:Google|Disney|FOX|Openbank|Santander)\b)/g, 'with '),
  common: ['design', 'designer', 'product', 'role', 'site', 'job'],
  names: ['Cristian', 'Serrano'],
  // Plain about it, good or poor: the level comes from what was found
  // (assistant/server/skills.js, level), never from the model.
  say: {
    en: {
      verdict: ({ level, met, near, total }) => `${{
        strong: '**Yes, he’s a strong fit.**', good: '**He’s a good fit, with some gaps.**',
        partial: '**He’s a partial fit.**', poor: '**He’s not a good fit for this one**, going by his site.',
      }[level]} ${met === total ? 'It shows everything the role asks for.' : `It shows ${met || 'none'} of the ${total} things the role asks for${near ? `, and comes close on ${near}` : ''}.`}`.replace('** It shows', '** His site shows'),
      near: 'Not quite, but close:',
      gaps: '**Worth double-checking with him:** {items}.',
      lacks: '**Known gaps:** {items}.',
      close: talk('You can reach him on', 'or at'),
      nothing: 'I couldn’t find any requirements in that. Paste the job description, and I’ll go through it.',
    },
    de: {
      verdict: ({ level, met, near, total }) => `${{
        strong: '**Ja, er passt sehr gut.**', good: '**Er passt gut, mit einigen Lücken.**',
        partial: '**Er passt teilweise.**', poor: '**Für diese Stelle passt er nicht gut**, nach dem, was auf seiner Website steht.',
      }[level]} Belegt: ${met} von ${total} Anforderungen${near ? `, ${near} weitere annähernd` : ''}.`,
      near: 'Nicht genau, aber nah dran:',
      gaps: '**Am besten direkt bei ihm nachfragen:** {items}.',
      lacks: '**Bekannte Lücken:** {items}.',
      close: talk('Er ist erreichbar auf', 'oder unter'),
      nothing: 'Darin habe ich keine Anforderungen gefunden. Mit der ganzen Stellenbeschreibung gehe ich sie durch.',
    },
    es: {
      verdict: ({ level, met, near, total }) => `${{
        strong: '**Sí, encaja muy bien.**', good: '**Encaja bien, con algunas faltas.**',
        partial: '**Encaja en parte.**', poor: '**No encaja bien en este puesto**, según su sitio.',
      }[level]} Su sitio muestra ${met} de las ${total} cosas que pide el puesto${near ? `, y se acerca en ${near}` : ''}.`,
      near: 'No exactamente, pero cerca:',
      gaps: '**Vale la pena confirmarlo con él:** {items}.',
      lacks: '**Lo que le falta:** {items}.',
      close: talk('Puedes escribirle en', 'o a'),
      nothing: 'No encontré requisitos en ese texto. Pega la descripción del puesto y la reviso.',
    },
  },
});
