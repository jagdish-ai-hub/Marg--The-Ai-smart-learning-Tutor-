/** Wires index.html: the "see a worked example" toggle. */

import { registerServiceWorker } from './pwa.js';

registerServiceWorker();

const exampleToggle = document.getElementById('example-toggle');
const exampleCard = document.getElementById('example-card');

exampleToggle.addEventListener('click', () => {
  const isOpen = !exampleCard.hidden;
  exampleCard.hidden = isOpen;
  exampleToggle.setAttribute('aria-expanded', String(!isOpen));
  exampleToggle.textContent = isOpen ? 'See a worked example ↓' : 'Hide the example ↑';
});
