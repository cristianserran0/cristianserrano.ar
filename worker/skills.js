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
export const forFit = (q) => ASKED.test(q) || (q.length > 300 && POSTING.filter((p) => p.test(q)).length >= 3);

// The CV (Home), whole, is evidence for any role; the search adds the rest.
const home = site.read('/');
const cv = home.sections.map((s) => ({
  title: s.heading === 'intro' ? 'His CV' : `His CV: ${s.heading}`, text: s.text,
  path: '/', at: s.heading === 'intro' ? '/' : `/#${site.slug(s.heading)}`, page: 'CV',
}));
// and the summary's facts: his notice period and work permit are on no page
const summary = { ...site.facts, path: '/llms.txt' };

const talk = (before, or) => `${before} [LinkedIn](https://www.linkedin.com/in/cristianserrano) ${or} cristianserrano@outlook.com.`;
export const checkFit = skill(CHECK_FIT, {
  title: 'Check the fit',
  // for the MCP server's prompt: what the person has to give
  input: { name: 'job_description', description: 'The job description, pasted as text' },
  when: forFit,
  answer: 'evidence',
  facts: [...cv, summary],
  say: {
    en: {
      open: 'Here’s what the role asks for, with what the site says about each, word for word.',
      near: 'Not stated. The closest is:',
      none: 'I didn’t find this on the site.',
      close: talk('What isn’t here is best asked directly: Cristian is on', 'and at'),
      nothing: 'I couldn’t find any requirements in that. Paste the job description, and I’ll go through it.',
    },
    de: {
      open: 'Das verlangt die Stelle, und das steht dazu wörtlich auf der Website (auf Englisch).',
      near: 'Nicht ausdrücklich. Am nächsten kommt:',
      none: 'Dazu habe ich auf der Website nichts gefunden.',
      close: talk('Was hier fehlt, fragt man ihn am besten direkt: Cristian ist auf', 'und unter'),
      nothing: 'Darin habe ich keine Anforderungen gefunden. Mit der ganzen Stellenbeschreibung gehe ich sie durch.',
    },
    es: {
      open: 'Esto es lo que pide el puesto, con lo que dice el sitio sobre cada punto, textual (en inglés).',
      near: 'No lo dice. Lo más cercano es:',
      none: 'No encontré esto en el sitio.',
      close: talk('Lo que falta, mejor preguntárselo directamente: Cristian está en', 'y en'),
      nothing: 'No encontré requisitos en ese texto. Pega la descripción del puesto y la reviso.',
    },
  },
});
