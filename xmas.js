/* Who Stole Christmas?: The Shadows Live, dressed for Christmas.
   The Elves (the good side) work in Santa's Workshop; the Humbugs hide amongst them, snatching an Elf each night.
   Underneath it's The Shadows: the same game, apps and rules. Only what's on the screen changes, for a game set up as a
   Christmas one (theme "xmas" on the game), or a page opened with ?xmas=1 before its game is known (the menu, the
   players' link). Each page's words, pictures and title are swapped as it draws them; the page's own data is untouched. */
(() => {
  const url = new URLSearchParams(location.search).get("xmas") === "1";
  let on = false, known = false; // known: the game itself has said whether it's a Christmas one

  // The words, in order (longer phrases first). Only text on the screen is changed, never what's saved.
  const W = [
    [/The Shadows Live/g, "Who Stole Christmas?"],
    [/← The Shadows\b/g, "← Back"],
    [/\bHollow Hall\b/g, "Santa's Workshop"],
    [/\b([Tt])he Shadows app\b/g, "$1he game's app"], [/\bfor The Shadows\b/g, "for this game"], [/\bto The Shadows\b/g, "to this game"], [/\bThe Shadows: /g, "Who Stole Christmas?: "],
    [/\bround table\b/g, "Christmas table"], [/\bRound table\b/g, "Christmas table"], [/\bRound Table\b/g, "Christmas Table"],
    [/\bThe Conclave\b/g, "The Hideout"], [/\bthe Conclave\b/g, "the Hideout"], [/\bConclave\b/g, "Hideout"],
    [/\bthe Crypt\b/g, "the Snow Globe"], [/\bThe Crypt\b/g, "The Snow Globe"], [/\bCrypt\b/g, "Snow Globe"],
    [/\b([Aa]) Guest\b/g, "$1n Elf"], [/\b([Aa]) guest\b/g, "$1n elf"],
    [/\bGuests\b/g, "Elves"], [/\bGuest\b/g, "Elf"], [/\bguests\b/g, "elves"], [/\bguest\b/g, "elf"],
    [/\bShadows\b/g, "Humbugs"], [/\bShadow\b/g, "Humbug"], [/\bshadows\b/g, "humbugs"], [/\bshadow\b/g, "humbug"],
    [/\b(may|to|can't|cannot|can|will|must|they|you|Humbugs|not) murder\b/g, "$1 snatch"],
    [/\bmurdered\b/g, "snatched"], [/\bMurdered\b/g, "Snatched"], [/\bmurders\b/g, "snatches"], [/\bMurders\b/g, "Snatches"],
    [/\bmurder\b/g, "snatching"], [/\bMurder\b/g, "Snatching"],
    [/\bseduction\b/g, "bribe"], [/\bSeduction\b/g, "Bribe"], [/\bseduced\b/g, "bribed"], [/\bseduce\b/g, "bribe"], [/\bSeduce\b/g, "Bribe"],
    [/\bbanishment\b/g, "sacking"], [/\bBanishment\b/g, "Sacking"], [/\bbanished\b/g, "sacked"], [/\bBanished\b/g, "Sacked"],
    [/\bbanishes\b/g, "sacks"], [/\bbanish\b/g, "sack"], [/\bBanish\b/g, "Sack"],
    [/\bghosts\b/g, "snowmen"], [/\bGhosts\b/g, "Snowmen"], [/\bghost\b/g, "snowman"], [/\bGhost\b/g, "Snowman"],
    [/\bthe castle\b/g, "the workshop"], [/\bThe castle\b/g, "The workshop"], [/\bcastle\b/g, "workshop"], [/\bCastle\b/g, "Workshop"],
    // The rooms of the video castle
    [/\bLibrary\b/g, "Toy Workshop"], [/\bGallery\b/g, "Wrapping Room"], [/\bChapel\b/g, "Reindeer Stables"], [/\bConservatory\b/g, "Tree Room"],
    [/\bKitchen\b/g, "Bakery"], [/\bGreat Hall\b/g, "Santa's Grotto"], [/\bCellar\b/g, "Sleigh Shed"], [/\bEntrance Hall\b/g, "Front Door"], [/\bDining Room\b/g, "Pantry"],
    // The pictures in the words
    [/🗡\uFE0F?/g, "😈"], [/🕯\uFE0F?/g, "🧝"], [/🌹/g, "🍪"], [/👻/g, "⛄"], [/🏰/g, "🎅"],
    [/📚/g, "🧸"], [/🖼\uFE0F?/g, "🎁"], [/⛪/g, "🦌"], [/🌿/g, "🎄"], [/🍷/g, "🛷"], [/🍽\uFE0F?/g, "🥧"], [/🏛\uFE0F?/g, "🎅"], [/🍳/g, "🥞"]
  ];
  const swap = s => { let t = s; for (const [a, b] of W) t = t.replace(a, b); return t; };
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
    else { mo.disconnect(); const u = new URL(location.href); u.searchParams.delete("xmas"); location.replace(u.href); } // (opened as Christmas, for a game that isn't: start again as it is)
  }
  // Is this a Christmas game? The page's own game (G), once it has one; until then, the link
  function check() {
    let g; try { g = typeof G !== "undefined" ? G : undefined; } catch (e) { g = undefined; } // (G is the page's own: not there yet, or not on this page)
    if (g && typeof g === "object") { known = true; setOn(g.theme === "xmas"); }
    else if (!known) setOn(url);
  }
  window.xmasOn = () => on;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check); else check();
  setInterval(check, 400);
})();
