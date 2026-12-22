/* Who Stole Christmas?: its own game, on The Shadows' engine.
   Its pages (christmas-*.html) are made from The Shadows' pages by tools/christmas.py, and dressed here: the class "xmas"
   (xmas.css: pine green, holly red, gold, falling snow), and the words and pictures on the screen swapped as the page draws
   them (xmas-words.js). Nothing saved in the game changes. A Christmas game is one set up as one (theme "xmas").
   Each game opens in its own pages: a Shadows page opened for a Christmas game goes to the Christmas one, and back. */
(() => {
  const XP = !!window.XMAS_PAGE; // one of Who Stole Christmas?'s own pages
  // The Shadows' page for each of Christmas's, and back
  const PAGES = [["shadows.html", "christmas-play.html"], ["shadows-host.html", "christmas-host.html"], ["shadows-show.html", "christmas-tv.html"],
    ["shadows-video.html", "christmas-video.html"], ["shadows-3d.html", "christmas-3d.html"]];
  function goOver(toXmas) {
    const here = location.pathname.split("/").pop() || "", p = PAGES.find(x => x[toXmas ? 0 : 1] === here);
    if (!p) return false;
    const u = new URL(location.href); u.pathname = u.pathname.replace(/[^/]*$/, p[toXmas ? 1 : 0]); u.searchParams.delete("xmas");
    location.replace(u.href); return true;
  }
  // An old Christmas link (?xmas=1) to a Shadows page: straight to the Christmas page
  if (!XP && new URLSearchParams(location.search).get("xmas") === "1" && goOver(true)) return;
  let on = false, gone = false;

  const { swap } = window.XMAS_WORDS;
  const PICS = [["shadows-logo.webp", "xmas-logo.webp"], ["title-the-shadows.webp", "title-who-stole-christmas.webp"],
    ["emblem-guest.webp", "emblem-elf.webp"], ["emblem-shadow.webp", "emblem-humbug.webp"], ["shadows-icon-180.png", "xmas-icon-180.png"], ["shadows-icon-192.png", "xmas-icon-192.png"]];
  const pic = src => { for (const [a, b] of PICS) if (src.includes(a)) return src.replace(a, b); return src; };
  const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "NOSCRIPT", "TITLE"]); // (the title: title(), below)
  function fixEl(el) {
    if (el.nodeType !== 1) return;
    for (const a of ["placeholder", "aria-label", "alt", "title"]) { const v = el.getAttribute(a); if (v) { const t = swap(v); if (t !== v) el.setAttribute(a, t); } }
    if (el.tagName === "IMG") { const s = el.getAttribute("src") || "", t = pic(s); if (t !== s) el.setAttribute("src", t); }
    if (el.tagName === "LINK" && /icon/.test(el.rel)) { const s = el.getAttribute("href") || "", t = pic(s); if (t !== s) el.setAttribute("href", t); }
  }
  function fix(root) {
    if (!on || !root) return;
    if (root.nodeType === 3) { if (!SKIP.has(root.parentNode && root.parentNode.nodeName)) { const t = swap(root.nodeValue); if (t !== root.nodeValue) root.nodeValue = t; } return; }
    if (root.nodeType !== 1) return;
    fixEl(root); if (SKIP.has(root.nodeName)) return;
    for (const el of root.querySelectorAll("*")) fixEl(el);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => SKIP.has(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n; (n = tw.nextNode());) { const t = swap(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
  }
  function title() { const t = document.title, x = t.replace(/^The Shadows Live\b|^The Shadows\b/, "Who Stole Christmas?"); if (x !== t) document.title = swap(x); }
  const mo = new MutationObserver(list => { if (!on) return; for (const m of list) { if (m.type === "characterData") fix(m.target); else if (m.type === "attributes") fixEl(m.target); else for (const n of m.addedNodes) fix(n); } title(); });
  function setOn(v) {
    if (v === on) return;
    on = v; document.documentElement.classList.toggle("xmas", on);
    if (on) { fix(document.head); fix(document.body); title(); mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["src", "alt", "placeholder", "aria-label", "title", "href"] }); }
    else mo.disconnect();
  }
  // Once the page knows its game (G): a Christmas game on a Shadows page, or a Shadows game on a Christmas page, moves across
  function check() {
    if (gone) return;
    let g; try { g = typeof G !== "undefined" ? G : undefined; } catch (e) { g = undefined; } // (G is the page's own: not there yet, or not on this page)
    if (g && typeof g === "object" && g.kind === "shadows" && (g.theme === "xmas") !== XP && goOver(!XP)) { gone = true; return; }
    if (XP) setOn(true);
  }
  window.xmasOn = () => on;
  if (XP) setOn(true); // (from the start: no flash of The Shadows)
  document.addEventListener("DOMContentLoaded", () => { if (on) { fix(document.body); title(); } check(); });
  setInterval(check, 400);
})();
