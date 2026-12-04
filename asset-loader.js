(() => {
  'use strict';

  // Keep later-page images off the network until their page is needed.
  function ensure(images) {
    return Promise.all([...new Set(images)].map(image => new Promise(resolve => {
      if (image.dataset.src) {
        image.src = image.dataset.src;
        delete image.dataset.src;
      }
      if (image.complete) {
        resolve(image.naturalWidth > 0);
        return;
      }
      image.addEventListener('load', () => resolve(true), { once: true });
      image.addEventListener('error', () => resolve(false), { once: true });
    }))).then(results => results.every(Boolean));
  }

  window.PeonyAssets = { ensure };
})();
