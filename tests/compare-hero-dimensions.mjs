import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const REF_URL = 'https://baed5859-a010-49ff-9d6a-b0da2c6e0ec8.app-preview.com/';
const APP_URL = 'http://localhost:5173/';
const OUT_DIR =
  'C:/Users/Ramchandra/.gemini/antigravity/brain/68033bdf-cb49-49e9-9eaa-f2cf1ba2bdb5/screenshots/hero-compare';

fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
  { name: '320x700', width: 320, height: 700 },
];

async function measureHero(page) {
  return page.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
        height: Math.round(r.height),
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
        paddingTop: s.paddingTop,
        paddingBottom: s.paddingBottom,
        display: s.display,
      };
    };

    const note = document.querySelector('.hero-slide.is-active .hero-note, .hero-note');
    const scroll = document.querySelector('.hero-scroll');
    let noteScrollOverlap = false;
    if (note && scroll) {
      const nr = note.getBoundingClientRect();
      const sr = scroll.getBoundingClientRect();
      noteScrollOverlap =
        nr.width > 0 &&
        sr.width > 0 &&
        !(nr.right < sr.left || nr.left > sr.right || nr.bottom < sr.top || nr.top > sr.bottom);
    }

    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      announcement: pick('.announcement'),
      header: pick('.site-header'),
      hero: pick('.hero'),
      heroMedia: pick('.hero-slide.is-active img, .hero-slide.is-active video, .hero > img'),
      heroCopy: pick('.hero-slide.is-active .hero-copy, .hero-copy'),
      eyebrow: pick('.hero-slide.is-active .hero-copy > .eyebrow, .hero-copy > .eyebrow'),
      h1: pick('.hero-slide.is-active h1, .hero h1'),
      desc: pick('.hero-slide.is-active .hero-copy > p, .hero-copy > p'),
      cta: pick('.hero-slide.is-active .primary-button, .hero .primary-button'),
      note: pick('.hero-slide.is-active .hero-note, .hero-note'),
      verticalLabel: pick('.hero-slide.is-active .vertical-label, .hero .vertical-label'),
      scroll: pick('.hero-scroll'),
      index: pick('.hero-index'),
      collection: pick('.collection'),
      noteScrollOverlap,
    };
  });
}

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const results = {};

  try {
    for (const vp of VIEWPORTS) {
      // 1. Measure Reference
      const refCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const refPage = await refCtx.newPage();
      let refMetrics = null;
      try {
        await refPage.goto(REF_URL, { waitUntil: 'load', timeout: 25000 });
        await refPage.waitForSelector('.hero h1', { timeout: 10000 });
        await refPage.waitForTimeout(600);
        refMetrics = await measureHero(refPage);
        await refPage.screenshot({ path: path.join(OUT_DIR, `ref-${vp.name}.png`), fullPage: false });
      } catch (e) {
        refMetrics = { error: e.message };
      }
      await refCtx.close();

      // 2. Measure App
      const appCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const appPage = await appCtx.newPage();
      await appPage.goto(APP_URL, { waitUntil: 'load', timeout: 25000 });
      await appPage.waitForSelector('.hero h1', { timeout: 10000 });
      await appPage.waitForTimeout(600);
      const appMetrics = await measureHero(appPage);
      await appPage.screenshot({ path: path.join(OUT_DIR, `app-${vp.name}.png`), fullPage: false });
      await appCtx.close();

      results[vp.name] = { ref: refMetrics, app: appMetrics };
    }

    fs.writeFileSync(path.join(OUT_DIR, 'metrics.json'), JSON.stringify(results, null, 2));
    console.log('Saved full comparison metrics and screenshots to:', OUT_DIR);
    for (const vp of VIEWPORTS) {
      const r = results[vp.name].ref;
      const a = results[vp.name].app;
      console.log(`\n=== ${vp.name} ===`);
      if (r.error) {
        console.log('  REF ERROR:', r.error);
      } else {
        console.log('  REF -> ann:', r.announcement?.height, 'hdr:', r.header?.height, 'hero:', r.hero?.height, 'h1:', r.h1?.fontSize, 'noteBottom:', r.note?.bottom, 'scrollTop:', r.scroll?.top, 'collTop:', r.collection?.top, 'overlap:', r.noteScrollOverlap);
      }
      console.log('  APP -> ann:', a.announcement?.height, 'hdr:', a.header?.height, 'hero:', a.hero?.height, 'h1:', a.h1?.fontSize, 'noteBottom:', a.note?.bottom, 'scrollTop:', a.scroll?.top, 'collTop:', a.collection?.top, 'overlap:', a.noteScrollOverlap, 'overflow:', a.overflow);
    }
  } finally {
    await browser.close();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
