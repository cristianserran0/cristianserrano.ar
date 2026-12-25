/* Starts the assistant in a page: with this site's configuration
   (assistant-site.ts) and what the page does for it, which the page's own
   script left ready (public/js/assistant-host.js, or agentic.js). */
import { mount, type Controls, type Host } from 'assistant/app/main';
import { site } from './assistant-site';

declare global {
  interface Window { AssistantHost?: { element: HTMLElement; host: Host; ready: (controls: Controls) => void } }
}

const page = window.AssistantHost;
if (page) {
  const controls = mount(page.element, site, page.host);
  page.ready(controls);
  // The experiment "20 chats" (experiments.ts), which the live site never has.
  const root = document.documentElement;
  if (root.hasAttribute('experiments')) {
    const fill = async () => {
      if (root.getAttribute('experiment-chats') !== 'many') return controls.samples(null);
      const { manyChats } = await import('./many-chats');
      controls.samples(manyChats());
    };
    if (root.hasAttribute('experiment-chats')) fill();
    new MutationObserver(fill).observe(root, { attributeFilter: ['experiment-chats'] });
  }
}
