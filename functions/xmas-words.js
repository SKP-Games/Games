// A copy of xmas-words.js, made by tools/christmas.py: change that one, then run the tool.
/* Who Stole Christmas?: the words. The Shadows' words on the screen (and in phone notifications), and their Christmas ones.
   Shared by the pages (xmas.js) and the notification server (functions/xmas-words.js is a copy: tools/christmas.py makes it). */
(function (root) {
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
  // Each phrase changed once, so changing it again changes nothing (the pages change the screen whenever it changes)
  const swap = s => { let t = String(s); for (const [a, b] of W) t = t.replace(a, b); return t; };
  if (typeof module !== "undefined" && module.exports) module.exports = { W, swap }; else root.XMAS_WORDS = { W, swap };
})(this);
