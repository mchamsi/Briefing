/**
 * Entry point used by vite.config.js: renders a page id to a full HTML document.
 * Page ids: home, work, pricing, contact, 404, case:<slug>
 */
import { home, work, pricingPage, contactPage, notFound, casePage } from './pages.js';

const pages = { home, work, pricing: pricingPage, contact: contactPage, 404: notFound };

export function renderPage(id, data) {
  if (id.startsWith('case:')) return casePage(data, id.slice(5));
  const page = pages[id];
  if (!page) throw new Error(`Unknown page "${id}"`);
  return page(data);
}
