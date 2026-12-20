'use strict';
// Reads a receipt photo on the phone with Tesseract.js (self-hosted in vendor/tesseract, loaded on first scan only).
window.PeraScan = (() => {
  const base = new URL('vendor/tesseract/', document.baseURI).href;
  let lib = null, worker = null, idle = 0, onProg = () => {};

  const loadLib = () => lib || (lib = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = base + 'tesseract.min.js'; s.onload = () => ok(window.Tesseract); s.onerror = () => { lib = null; no(new Error('ocr load failed')); };
    document.head.appendChild(s);
  }));

  async function getWorker() {
    if (worker) return worker;
    const T = await loadLib();
    // workerBlobURL:false keeps the worker on our own origin so the page CSP needs no blob: scripts.
    worker = T.createWorker('eng', 1, {
      workerPath: base + 'worker.min.js', corePath: base, langPath: base.replace(/\/$/, ''), workerBlobURL: false,
      logger: m => { if (m.status === 'recognizing text') onProg(m.progress); else if (/^loading/.test(m.status)) onProg(-1); },
    }).catch(e => { worker = null; throw e; });
    return worker;
  }

  // Phone photos are big and coloured; OCR does better on a smaller greyscale copy with stretched contrast.
  async function prep(file) {
    // Older engines reject the option; they already apply EXIF rotation or ignore it.
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    const im = g.getImageData(0, 0, w, h), p = im.data; let lo = 255, hi = 0;
    for (let i = 0; i < p.length; i += 4) { const v = p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114; p[i] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
    const span = Math.max(1, hi - lo);
    for (let i = 0; i < p.length; i += 4) { const v = (p[i] - lo) * 255 / span; p[i] = p[i + 1] = p[i + 2] = v; }
    g.putImageData(im, 0, 0);
    return c;
  }

  async function read(file, progress) {
    if (!file || !/^image\//.test(file.type) || file.size > 25e6) throw new Error('not an image');
    clearTimeout(idle); // a scan in progress must never be terminated by the previous scan's idle timer
    onProg = progress || (() => {});
    const [w, img] = await Promise.all([getWorker(), prep(file)]);
    const { data } = await w.recognize(img);
    clearTimeout(idle); idle = setTimeout(() => { w.terminate(); worker = null; }, 60000); // free memory when not scanning
    return data.text || '';
  }
  return { read };
})();
