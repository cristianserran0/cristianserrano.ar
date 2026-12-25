/* Twenty chats, for the experiment "20 chats" (experiments.ts): the most the
   list of chats holds. They are the answers written ahead, one a chat, so
   what they say is what the site says. Loaded only while it is on. */
import type { Sample } from 'assistant/app/main';
// @ts-ignore: plain JavaScript, shared with the Worker
import { all, Q } from './assistant-answers.js';

interface Written { where: string; question: string; answer: string; read: { title: string; path: string }[]; suggestions: string[] }

export function manyChats(): Sample[] {
  return (all() as Written[]).map((a, i) => ({
    id: 'sample-' + i,
    // the same two questions are asked on every case study: named by it
    name: a.question === Q.role ? `${a.where}: his role` : a.question === Q.special ? `${a.where}: what’s special` : undefined,
    messages: [
      { from: 'user', text: [a.question] },
      { from: 'assistant', md: a.answer, read: a.read, suggestions: a.suggestions },
    ],
  }));
}
