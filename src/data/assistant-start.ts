/* Starts the assistant in a page: with this site's configuration
   (assistant-site.ts) and what the page does for it, which the page's own
   script left ready (public/js/assistant-host.js, or agentic.js). */
import { mount, type Controls, type Host } from 'assistant/app/main';
import { site } from './assistant-site';

declare global {
  interface Window { AssistantHost?: { element: HTMLElement; host: Host; ready: (controls: Controls) => void } }
}

const page = window.AssistantHost;
if (page) page.ready(mount(page.element, site, page.host));
