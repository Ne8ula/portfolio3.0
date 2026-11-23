async function watchArrival(page) {
  await page.addInitScript(() => {
    const timing = window.__captureArrival = { ready: null, end: null, inputs: 0 };
    let busy = false;
    const input = () => { if (timing.end === null) timing.inputs++; };
    addEventListener('keydown', input); addEventListener('pointerdown', input);
    const observer = new MutationObserver(() => {
      const stage = document.querySelector('[data-nd-stage]');
      if (!stage || stage.dataset.ready !== 'true') return;
      timing.ready ??= performance.now();
      busy ||= stage.dataset.busy === 'true';
      if (busy && stage.dataset.busy === 'false') { timing.end = performance.now(); observer.disconnect(); }
    });
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-ready', 'data-busy'] });
  });
}
async function readArrival(page) {
  return page.evaluate(() => {
    const t = window.__captureArrival, paint = performance.getEntriesByName('first-paint')[0]?.startTime;
    if (paint === undefined || t?.ready === null || t?.end === null) throw new Error('First-paint, ready or Arrive-end timestamp missing');
    return { firstPaint: paint, ready: t.ready, arriveEnd: t.end, paintToReady: t.ready - paint, paintToArriveEnd: t.end - paint, inputs: t.inputs, clock: 'page performance.now(), first fresh visit; no capture-clock overrides' };
  });
}
module.exports = { watchArrival, readArrival };
