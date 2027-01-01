// Blood on the Clocktower characters shared by the Storyteller and Player apps.
// The names belong to The Pandemonium Institute; the symbols are our own.
/* ---------- Characters ---------- */
// [name, symbol, ability]. A * after "night" means not the first night.
const SCRIPTS = {
  tb: { name: "Trouble Brewing", roles: {
    townsfolk: [
      ["Washerwoman", "🧺", "You start knowing that 1 of 2 players is a particular Townsfolk."],
      ["Librarian", "📚", "You start knowing that 1 of 2 players is a particular Outsider. (Or that zero are in play.)"],
      ["Investigator", "🔍", "You start knowing that 1 of 2 players is a particular Minion."],
      ["Chef", "🍳", "You start knowing how many pairs of evil players there are."],
      ["Empath", "💞", "Each night, you learn how many of your 2 alive neighbours are evil."],
      ["Fortune Teller", "🔮", "Each night, choose 2 players: you learn if either is a Demon. There is a good player that registers as a Demon to you."],
      ["Undertaker", "⚰️", "Each night*, you learn which character died by execution today."],
      ["Monk", "🙏", "Each night*, choose a player (not yourself): they are safe from the Demon tonight."],
      ["Ravenkeeper", "🪶", "If you die at night, you are woken to choose a player: you learn their character."],
      ["Virgin", "🕊️", "The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately."],
      ["Slayer", "🏹", "Once per game, during the day, publicly choose a player: if they are the Demon, they die."],
      ["Soldier", "🛡️", "You are safe from the Demon."],
      ["Mayor", "🎩", "If only 3 players live & no execution occurs, your team wins. If you die at night, another player might die instead."]
    ],
    outsider: [
      ["Butler", "🛎️", "Each night, choose a player (not yourself): tomorrow, you may only vote if they are voting too."],
      ["Drunk", "🍺", "You do not know you are the Drunk. You think you are a Townsfolk character, but you are not."],
      ["Recluse", "🕸️", "You might register as evil & as a Minion or Demon, even if dead."],
      ["Saint", "😇", "If you die by execution, your team loses."]
    ],
    minion: [
      ["Poisoner", "🧪", "Each night, choose a player: they are poisoned tonight and tomorrow day."],
      ["Spy", "🕵️", "Each night, you see the Grimoire. You might register as good & as a Townsfolk or Outsider, even if dead."],
      ["Scarlet Woman", "💋", "If there are 5 or more players alive & the Demon dies, you become the Demon. (Travellers don't count.)"],
      ["Baron", "🏰", "There are extra Outsiders in play. [+2 Outsiders]"]
    ],
    demon: [
      ["Imp", "😈", "Each night*, choose a player: they die. If you kill yourself this way, a Minion becomes the Imp."]
    ]
  } },
  bmr: { name: "Bad Moon Rising", roles: {
    townsfolk: [
      ["Grandmother", "👵", "You start knowing a good player & their character. If the Demon kills them, you die too."],
      ["Sailor", "⚓", "Each night, choose an alive player: either you or they are drunk until dusk. You can't die."],
      ["Chambermaid", "🧹", "Each night, choose 2 alive players (not yourself): you learn how many woke tonight due to their ability."],
      ["Exorcist", "✝️", "Each night*, choose a player (different to last night): the Demon, if chosen, learns who you are then doesn't wake tonight."],
      ["Innkeeper", "🛏️", "Each night*, choose 2 players: they can't die tonight, but 1 is drunk until dusk."],
      ["Gambler", "🎲", "Each night*, choose a player & guess their character: if you guess wrong, you die."],
      ["Gossip", "🗣️", "Each day, you may make a public statement. Tonight, if it was true, a player dies."],
      ["Courtier", "🍷", "Once per game, at night, choose a character: they are drunk for 3 nights & 3 days."],
      ["Professor", "🎓", "Once per game, at night*, choose a dead player: if they are a Townsfolk, they are resurrected."],
      ["Minstrel", "🎻", "When a Minion dies by execution, all other players (except Travellers) are drunk until dusk tomorrow."],
      ["Tea Lady", "🫖", "If both your alive neighbours are good, they can't die."],
      ["Pacifist", "☮️", "Executed good players might not die."],
      ["Fool", "🃏", "The first time you die, you don't."]
    ],
    outsider: [
      ["Goon", "🥊", "Each night, the 1st player to choose you with their ability is drunk until dusk. You become their alignment."],
      ["Lunatic", "🤪", "You think you are a Demon, but you are not. The Demon knows who you are & who you choose at night."],
      ["Tinker", "🔧", "You might die at any time."],
      ["Moonchild", "🌙", "When you learn that you died, publicly choose 1 alive player. Tonight, if it was a good player, they die."]
    ],
    minion: [
      ["Godfather", "🌹", "You start knowing which Outsiders are in play. If 1 died today, choose a player tonight: they die. [−1 or +1 Outsider]"],
      ["Devil's Advocate", "⚖️", "Each night, choose a living player (different to last night): if executed tomorrow, they don't die."],
      ["Assassin", "🗡️", "Once per game, at night*, choose a player: they die, even if for some reason they could not."],
      ["Mastermind", "♟️", "If the Demon dies by execution (ending the game), play for 1 more day. If a player is then executed, their team loses."]
    ],
    demon: [
      ["Zombuul", "🧟", "Each night*, if no-one died today, choose a player: they die. The 1st time you die, you live but register as dead."],
      ["Pukka", "🦟", "Each night, choose a player: they are poisoned. The previously poisoned player dies then becomes healthy."],
      ["Shabaloth", "👹", "Each night*, choose 2 players: they die. A dead player you chose last night might be regurgitated."],
      ["Po", "🔥", "Each night*, you may choose a player: they die. If your last choice was no-one, choose 3 players tonight."]
    ]
  } },
  snv: { name: "Sects & Violets", roles: {
    townsfolk: [
      ["Clockmaker", "🕰️", "You start knowing how many steps from the Demon to its nearest Minion."],
      ["Dreamer", "💤", "Each night, choose a player (not yourself or Travellers): you learn 1 good & 1 evil character, 1 of which is correct."],
      ["Snake Charmer", "🐍", "Each night, choose an alive player: a chosen Demon swaps characters & alignments with you & is then poisoned."],
      ["Mathematician", "🧮", "Each night, you learn how many players' abilities worked abnormally (since dawn) due to another character's ability."],
      ["Flowergirl", "💐", "Each night*, you learn if a Demon voted today."],
      ["Town Crier", "📣", "Each night*, you learn if a Minion nominated today."],
      ["Oracle", "👁️", "Each night*, you learn how many dead players are evil."],
      ["Savant", "🧠", "Each day, you may visit the Storyteller to learn 2 things in private: 1 is true & 1 is false."],
      ["Seamstress", "🧵", "Once per game, at night, choose 2 players (not yourself): you learn if they are the same alignment."],
      ["Philosopher", "🏛️", "Once per game, at night, choose a good character: gain that ability. If this character is in play, they are drunk."],
      ["Artist", "🎨", "Once per game, during the day, privately ask the Storyteller any yes/no question."],
      ["Juggler", "🤹", "On your 1st day, publicly guess up to 5 players' characters. That night, you learn how many you got correct."],
      ["Sage", "🦉", "If the Demon kills you, you learn that it is 1 of 2 players."]
    ],
    outsider: [
      ["Mutant", "🧬", "If you are \"mad\" about being an Outsider, you might be executed."],
      ["Sweetheart", "💘", "When you die, 1 player is drunk from now on."],
      ["Barber", "💈", "If you died today or tonight, the Demon may choose 2 players (not another Demon) to swap characters."],
      ["Klutz", "🍌", "When you learn that you died, publicly choose 1 alive player: if they are evil, your team loses."]
    ],
    minion: [
      ["Evil Twin", "👯", "You & an opposing player know each other. If the good player is executed, evil wins. Good can't win if you both live."],
      ["Witch", "🧙", "Each night, choose a player: if they nominate tomorrow, they die. If just 3 players live, you lose this ability."],
      ["Cerenovus", "🌀", "Each night, choose a player & a good character: they are \"mad\" they are this character tomorrow, or might be executed."],
      ["Pit-Hag", "🐸", "Each night*, choose a player & a character they become (if not in play). If a Demon is made, deaths tonight are arbitrary."]
    ],
    demon: [
      ["Fang Gu", "🐉", "Each night*, choose a player: they die. The 1st Outsider this kills becomes an evil Fang Gu & you die instead. [+1 Outsider]"],
      ["Vigormortis", "🦴", "Each night*, choose a player: they die. Minions you kill keep their ability & poison 1 Townsfolk neighbour. [−1 Outsider]"],
      ["No Dashii", "🦑", "Each night*, choose a player: they die. Your 2 Townsfolk neighbours are poisoned."],
      ["Vortox", "🌪️", "Each night*, choose a player: they die. Townsfolk abilities yield false info. Each day, if no-one is executed, evil wins."]
    ]
  } },
  // A homebrew script by Tej
  op: { name: "Onion Pies (by Tej)", roles: {
    townsfolk: [
      ["Noble", "💎", "You start knowing 3 players, 1 and only 1 of which is evil."],
      ["Chef", "🍳", "You start knowing how many pairs of evil players there are."],
      ["Washerwoman", "🧺", "You start knowing that 1 of 2 players is a particular Townsfolk."],
      ["Librarian", "📚", "You start knowing that 1 of 2 players is a particular Outsider. (Or that zero are in play.)"],
      ["Pixie", "🧚", "You start knowing 1 in-play Townsfolk. If you were mad that you were this character, you gain their ability when they die."],
      ["Empath", "💞", "Each night, you learn how many of your 2 alive neighbours are evil."],
      ["Fortune Teller", "🔮", "Each night, choose 2 players: you learn if either is a Demon. There is a good player that registers as a Demon to you."],
      ["Monk", "🙏", "Each night*, choose a player (not yourself): they are safe from the Demon tonight."],
      ["Slayer", "🏹", "Once per game, during the day, publicly choose a player: if they are the Demon, they die."],
      ["Soldier", "🛡️", "You are safe from the Demon."],
      ["Ravenkeeper", "🪶", "If you die at night, you are woken to choose a player: you learn their character."],
      ["Virgin", "🕊️", "The 1st time you are nominated, if the nominator is a Townsfolk, they are executed immediately."],
      ["Cannibal", "🍖", "You have the ability of the recently killed executee. If they are evil, you are poisoned until a good player dies by execution."],
      ["Mayor", "🎩", "If only 3 players live & no execution occurs, your team wins. If you die at night, another player might die instead."]
    ],
    outsider: [
      ["Ogre", "🧌", "On your 1st night, choose a player (not yourself): you become their alignment (you don't know which) even if drunk or poisoned."],
      ["Saint", "😇", "If you die by execution, your team loses."],
      ["Recluse", "🕸️", "You might register as evil & as a Minion or Demon, even if dead."],
      ["Drunk", "🍺", "You do not know you are the Drunk. You think you are a Townsfolk character, but you are not."]
    ],
    minion: [
      ["Poisoner", "🧪", "Each night, choose a player: they are poisoned tonight and tomorrow day."],
      ["Spy", "🕵️", "Each night, you see the Grimoire. You might register as good & as a Townsfolk or Outsider, even if dead."],
      ["Baron", "🏰", "There are extra Outsiders in play. [+2 Outsiders]"],
      ["Scarlet Woman", "💋", "If there are 5 or more players alive & the Demon dies, you become the Demon. (Travellers don't count.)"],
      ["Marionette", "🎎", "You think you are a good character, but you are not. The Demon knows who you are. [You neighbour the Demon]"]
    ],
    demon: [
      ["Imp", "😈", "Each night*, choose a player: they die. If you kill yourself this way, a Minion becomes the Imp."]
    ]
  },
  // Jinxes: how two characters work together on this script
  jinxes: [
    ["Recluse", "Ogre", "If the Recluse registers as evil to the Ogre, the Ogre learns that they are evil."],
    ["Spy", "Ogre", "The Spy registers as evil to the Ogre."]
  ] },
  // A homebrew script by Bobby, with its own special rules: everyone is good, and wins or loses together
  co: { name: "Coöptoration (by Bobby)", roles: {
    townsfolk: [
      ["Sailor", "⚓", "Each night, choose an alive player: either you or they are drunk until dusk. You can't die."],
      ["Preacher", "📖", "Each night, choose a player: a Minion, if chosen, learns this. All chosen Minions have no ability."],
      ["Slayer", "🏹", "Once per game, during the day, publicly choose a player: if they are the Demon, they die."],
      ["Alchemist", "⚗️", "You have a Minion ability. When using this, the Storyteller may prompt you to choose differently."],
      ["Tea Lady", "🫖", "If both your alive neighbours are good, they can't die."],
      ["Fool", "🃏", "The first time you die, you don't."]
    ],
    outsider: [
      ["Hermit", "🏚️", "You have all Outsider abilities. [−0 or −1 Outsider]"],
      ["Butler", "🛎️", "Each night, choose a player (not yourself): tomorrow, you may only vote if they are voting too."],
      ["Tinker", "🔧", "You might die at any time."],
      ["Saint", "😇", "If you die by execution, your team loses."]
    ],
    minion: [
      ["Devil's Advocate", "⚖️", "Each night, choose a living player (different to last night): if executed tomorrow, they don't die."],
      ["Witch", "🧙", "Each night, choose a player: if they nominate tomorrow, they die. If just 3 players live, you lose this ability."]
    ],
    demon: [
      ["Pukka", "🦟", "Each night, choose a player: they are poisoned. The previously poisoned player dies then becomes healthy."],
      ["Lleech", "🪱", "Each night*, choose a player: they die. You start by choosing a player: they are poisoned. You die if & only if they are dead."]
    ]
  },
  // Loric: rules for the whole game, not characters anyone has. Tor: nobody learns their character or side,
  // and (torReveal false) this script's rules say they don't learn it when they die either.
  loric: [
    ["Tor", "❔", "Players don't know their character or alignment. They learn them when they die."],
    ["Bootlegger", "🏴‍☠️", "This script has homebrew characters or rules."]
  ],
  torReveal: false,
  // The script's own special rules, as its author wrote them
  rules: [
    "All players are good.",
    "Everyone wins or loses together. Good wins by killing the demon. Evil wins if only two players are alive and one of them is the demon.",
    "You do not learn your character when you die.",
    "You may not choose yourself.",
    "You may not choose anyone that you have previously chosen.",
    "You may not knowingly choose a dead player.",
    "If you choose at night, you must assume that you are the Butler, and must vote as if that is the case, only voting if your \"master\" is also voting.",
    "The Recluse ability always registers as good and as the demon.",
    "If the Preacher chooses a Minion, the Minion does not learn this."
  ],
  jinxes: [
    ["Lleech", "Slayer", "If the Slayer slays the Lleech host, the host dies."]
  ] },
  // A Teensyville script: for 5 or 6 players
  tv: { name: "Teensyville Brewing", roles: {
    townsfolk: [
      ["Chef", "🍳", "You start knowing how many pairs of evil players there are."],
      ["Monk", "🙏", "Each night*, choose a player (not yourself): they are safe from the Demon tonight."],
      ["Fortune Teller", "🔮", "Each night, choose 2 players: you learn if either is a Demon. There is a good player that registers as a Demon to you."],
      ["Empath", "💞", "Each night, you learn how many of your 2 alive neighbours are evil."],
      ["Washerwoman", "🧺", "You start knowing that 1 of 2 players is a particular Townsfolk."],
      ["Mayor", "🎩", "If only 3 players live & no execution occurs, your team wins. If you die at night, another player might die instead."]
    ],
    outsider: [
      ["Saint", "😇", "If you die by execution, your team loses."],
      ["Drunk", "🍺", "You do not know you are the Drunk. You think you are a Townsfolk character, but you are not."]
    ],
    minion: [
      ["Spy", "🕵️", "Each night, you see the Grimoire. You might register as good & as a Townsfolk or Outsider, even if dead."],
      ["Poisoner", "🧪", "Each night, choose a player: they are poisoned tonight and tomorrow day."]
    ],
    demon: [
      ["Imp", "😈", "Each night*, choose a player: they die. If you kill yourself this way, a Minion becomes the Imp."]
    ]
  } }
};
// ✈️ Travellers: for players who arrive late or leave early. They're not in the bag or the setup numbers;
// the Storyteller gives them a character (which everyone knows) and a side (which only they know).
SCRIPTS.tb.travellers = [
  ["Scapegoat", "🐐", "If a player of your alignment is executed, you might be executed instead."],
  ["Gunslinger", "🔫", "Each day, after the 1st vote has been tallied, you may choose a player that voted: they die."],
  ["Beggar", "🥣", "You must use a vote token to vote. If a dead player gives you theirs, you learn their alignment. You are sober & healthy."],
  ["Bureaucrat", "📜", "Each night, choose a player (not yourself): their vote counts as 3 votes tomorrow."],
  ["Thief", "🦹", "Each night, choose a player (not yourself): their vote counts negatively tomorrow."]
];
SCRIPTS.bmr.travellers = [
  ["Apprentice", "🎓", "On your 1st night, you gain a Townsfolk ability (if good) or a Minion ability (if evil)."],
  ["Matron", "👵", "Each day, you may choose up to 3 sets of 2 players to swap seats. Players may not leave their seats to talk in private."],
  ["Judge", "⚖️", "Once per game, if another player nominated, you may choose to force the current execution to pass or fail."],
  ["Bishop", "⛪", "Only the Storyteller can nominate. At least 1 opposing player must be nominated each day."],
  ["Voudon", "🪆", "Only you & the dead can vote. They don't need a vote token to do so. A 50% majority is not required."]
];
SCRIPTS.snv.travellers = [
  ["Barista", "☕", "Each night, until dusk, 1) a player becomes sober, healthy & gets true info, or 2) their ability works twice. They learn which."],
  ["Harlot", "💋", "Each night*, choose a living player: if they agree, you learn their character, but you both might die."],
  ["Butcher", "🔪", "Each day, after the 1st execution, you may nominate again."],
  ["Bone Collector", "⚱️", "Once per game, at night*, choose a dead player: they regain their ability until dusk."],
  ["Deviant", "🤡", "If you were funny today, you cannot die by exile."]
];
// More scripts made only from characters above. Each one names its characters; their symbols and abilities come from
// the scripts above. [key, name, note, { team: [names] }, recommended Travellers]
const findChar = n => {
  for (const sc of Object.values(SCRIPTS)) for (const list of [...Object.values(sc.roles), sc.travellers || []]) { const r = list.find(x => x[0] === n); if (r) return r; }
  throw new Error(`No character called ${n}`);
};
for (const [key, name, roles, travellers] of [
  ["twv", "Trouble with Violets", {
    townsfolk: ["Washerwoman", "Librarian", "Investigator", "Chef", "Empath", "Fortune Teller", "Undertaker", "Monk", "Ravenkeeper", "Virgin", "Slayer", "Soldier", "Mayor"],
    outsider: ["Butler", "Drunk", "Recluse", "Saint"],
    minion: ["Evil Twin", "Witch", "Cerenovus", "Pit-Hag"],
    demon: ["Fang Gu", "Vigormortis", "No Dashii", "Vortox"] }],
  ["sp", "Strings Pulling", {
    townsfolk: ["Investigator", "Chef", "Washerwoman", "Librarian", "Empath", "Fortune Teller", "Undertaker", "Monk", "Slayer", "Soldier", "Ravenkeeper", "Virgin", "Mayor"],
    outsider: ["Butler", "Saint", "Recluse", "Drunk"],
    minion: ["Poisoner", "Spy", "Baron", "Scarlet Woman", "Marionette"],
    demon: ["Imp"] }],
  ["ecp", "Everyone Can Play (by Ben Burns)", {
    townsfolk: ["Librarian", "Clockmaker", "Grandmother", "Fortune Teller", "Empath", "Monk", "Undertaker", "Gambler", "Artist", "Slayer", "Fool", "Ravenkeeper", "Mayor"],
    outsider: ["Drunk", "Recluse", "Saint", "Moonchild"],
    minion: ["Baron", "Poisoner", "Assassin", "Devil's Advocate", "Spy", "Scarlet Woman"],
    demon: ["Imp"] }],
  ["db", "Double Brewing (by ericmw)", {
    townsfolk: ["Washerwoman", "Librarian", "Investigator", "Chef", "Empath", "Fortune Teller", "Undertaker", "Innkeeper", "Ravenkeeper", "Gambler", "Slayer", "Fool", "Mayor"],
    outsider: ["Moonchild", "Recluse", "Drunk", "Klutz"],
    minion: ["Spy", "Scarlet Woman", "Assassin", "Godfather"],
    demon: ["Imp", "No Dashii"] },
    ["Bureaucrat", "Bone Collector", "Apprentice", "Judge", "Beggar"]]
]) SCRIPTS[key] = { name, roles: Object.fromEntries(Object.entries(roles).map(([t, ns]) => [t, ns.map(findChar)])), ...(travellers ? { travellers: travellers.map(findChar) } : {}) };
// A homebrew script by Ravin, with its own special rules: Tor (nobody knows their character or side until they die),
// and everyone plays for the town, the Minions and Demon included
SCRIPTS.wai = { name: "Who Am I? (by Ravin)", roles: Object.fromEntries(Object.entries({
    townsfolk: ["Washerwoman", "Librarian", "Investigator", "Chef", "Empath", "Fortune Teller", "Undertaker", "Monk", "Virgin", "Slayer", "Dreamer", "Seamstress", "Fool"],
    outsider: ["Moonchild", "Sweetheart", "Recluse", "Tinker"],
    minion: ["Poisoner", "Baron", "Scarlet Woman", "Devil's Advocate"],
    demon: ["Imp"] }).map(([t, ns]) => [t, ns.map(findChar)])),
  loric: SCRIPTS.co.loric,
  // Said to a player when the Storyteller shows them their real character, once they've died
  deadNote: "Remember: you still play for the town, and win or lose with everyone else.",
  rules: [
    "Demon and Minion characters still count as evil for every ability, but their players are on the town's team and win or lose with everyone else.",
    "Minion and Demon players are woken and make their own choices at night, without knowing what those choices do.",
    "Everyone wins together if the Demon dies. Everyone loses if only two players are left alive.",
    "When a player dies, the Storyteller shows them their real character and alignment, and reminds them they still play for the town.",
    "If a Minion becomes the Demon (through the Scarlet Woman or an Imp star-pass), the Storyteller does not tell them. They are woken as normal, and their choices now count as the Demon's."
  ] };
// Its Teensyville version (for 5 or 6 players), with the same Loric and the first four rules
SCRIPTS.wait = { name: "Who Am I? Teensy (by Ravin)", roles: Object.fromEntries(Object.entries({
    townsfolk: ["Washerwoman", "Librarian", "Empath", "Fortune Teller", "Slayer", "Fool"],
    outsider: ["Moonchild", "Recluse"],
    minion: ["Poisoner", "Devil's Advocate"],
    demon: ["Imp"] }).map(([t, ns]) => [t, ns.map(findChar)])),
  loric: SCRIPTS.wai.loric, deadNote: SCRIPTS.wai.deadNote, rules: SCRIPTS.wai.rules.slice(0, 4) };
// Our own character icons, drawn for these apps: Trouble Brewing, its Travellers, and the characters of the extra scripts. Good characters are blue,
// evil ones red, and Travellers (who can be either) half and half. They sit on parchment, like a real token.
// Other characters keep their symbols. Each character's .emoji is a symbol for plain-text places (a <select>).
const ROLE_ART = ["Washerwoman", "Librarian", "Investigator", "Chef", "Empath", "Fortune Teller", "Undertaker", "Monk", "Ravenkeeper", "Virgin", "Slayer", "Soldier", "Mayor",
  "Butler", "Drunk", "Recluse", "Saint", "Poisoner", "Spy", "Scarlet Woman", "Baron", "Imp", "Scapegoat", "Gunslinger", "Beggar", "Bureaucrat", "Thief",
  // Drawn for Trouble with Violets, Strings Pulling, Everyone Can Play and Double Brewing
  "Clockmaker", "Grandmother", "Gambler", "Artist", "Fool", "Innkeeper", "Moonchild", "Klutz", "Evil Twin", "Witch", "Cerenovus", "Pit-Hag", "Marionette",
  "Assassin", "Devil's Advocate", "Godfather", "Fang Gu", "Vigormortis", "No Dashii", "Vortox", "Bone Collector", "Apprentice", "Judge",
  // Drawn for Who Am I?
  "Dreamer", "Seamstress", "Sweetheart", "Tinker"];
const EMOJI = {};
const roleArt = n => `<img class="ri" src="img/roles/${n.toLowerCase().replace(/'/g, "").replace(/ /g, "-")}.svg?v=328" alt="" draggable="false">`;
// Characters without our own drawing keep their symbol, tinted in their team's colour: blue for Townsfolk,
// light blue for Outsiders, red for Minions and Demons (Travellers keep their natural colours)
const HUE = { townsfolk: "tf", outsider: "os", minion: "ev", demon: "ev" };
for (const sc of Object.values(SCRIPTS)) for (const [t, list] of [...Object.entries(sc.roles), ["traveller", sc.travellers || []]]) for (const r of list) {
  EMOJI[r[0]] = EMOJI[r[0]] || r[1];
  if (r[1].startsWith("<")) continue;
  r[1] = ROLE_ART.includes(r[0]) ? roleArt(r[0]) : HUE[t] ? `<span class="hue hue-${HUE[t]}">${r[1]}</span>` : r[1];
}
// The tints: each symbol is turned to greys, then the greys mapped onto shades of the team's colour
if (typeof document !== "undefined") {
  const tint = (id, R, G, B) => `<filter id="hue-${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${R}"/><feFuncG type="table" tableValues="${G}"/><feFuncB type="table" tableValues="${B}"/></feComponentTransfer></filter>`;
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${tint("tf", "0.03 0.07 0.18 0.55 0.85", "0.13 0.25 0.45 0.75 0.93", "0.28 0.47 0.78 0.95 1")}${tint("os", "0.07 0.12 0.35 0.68 0.92", "0.25 0.38 0.65 0.86 0.97", "0.40 0.56 0.88 0.98 1")}${tint("ev", "0.22 0.42 0.66 0.80 0.93", "0.03 0.05 0.09 0.20 0.55", "0.04 0.06 0.09 0.18 0.5")}</svg>`;
  const add = () => document.body.insertAdjacentHTML("afterbegin", defs);
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
}
if (typeof document !== "undefined") document.head.insertAdjacentHTML("beforeend", `<style>
  .ri { width: 1.3em; height: 1.3em; vertical-align: -.3em; object-fit: contain; border-radius: 50%; box-sizing: border-box; padding: .06em;
    background: radial-gradient(circle at 40% 32%, #fdf7e8 0%, #efe4c9 55%, #d8c69c 100%); }
  .disc .ri { background: none; padding: 0; width: 1.35em; height: 1.35em; }
  .hue { display: inline-block; } .hue-tf { filter: url(#hue-tf); } .ri.hue-tf { filter: url(#hue-tf); } .hue-os { filter: url(#hue-os); } .hue-ev { filter: url(#hue-ev); }
  /* A token face: a big character picture (no white circle), with the name curved along the bottom edge */
  .tf.tf { position: relative; container-type: inline-size; padding: 0; flex-shrink: 0; }
  .tf > .ico.tf-ico { font-size: 40cqi; line-height: 1; transform: translateY(-7cqi); }
  .tf > .ico.tf-ico .ri { background: none; padding: 0; width: 1.3em; height: 1.3em; vertical-align: top; filter: drop-shadow(0 .6cqi .5cqi rgba(60, 40, 10, .35)); }
  .tf > .ico.tf-ico .ri.hue-tf { filter: url(#hue-tf) drop-shadow(0 .6cqi .5cqi rgba(60, 40, 10, .35)); }
  .tf > .tf-leaves { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; filter: drop-shadow(0 .4cqi .4cqi rgba(60, 40, 10, .35)); }
  @container (max-width: 44px) { .tf-leaves { display: none; } }
  .tf > .tf-name { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .tf-name text { fill: currentColor; font-family: var(--font-display), "IM Fell English SC", Georgia, serif; font-weight: 700; letter-spacing: .03em; }
</style>`);
// The character's picture and its name curved along the bottom of a round token (the token gets class "tf")
// The night order: who wakes on the first night, and on the other nights (the Storyteller app follows it)
const FIRST_NIGHT = ["TOLD", "TRAVEL", "Philosopher", "Barista", "Bureaucrat", "Thief", "Apprentice", "MINION", "Lunatic", "DEMON", "Sailor", "Preacher", "Lleech", "Courtier", "Poisoner", "Snake Charmer", "Godfather", "Devil's Advocate", "Evil Twin", "Witch", "Cerenovus", "Pukka", "Pixie", "Washerwoman", "Librarian", "Investigator", "Chef", "Empath", "Fortune Teller", "Butler", "Grandmother", "Clockmaker", "Dreamer", "Seamstress", "Noble", "Spy", "Ogre", "Chambermaid", "Mathematician"];
const OTHER_NIGHTS = ["TOLD", "Philosopher", "Barista", "Bureaucrat", "Thief", "Bone Collector", "Poisoner", "Sailor", "Preacher", "Courtier", "Innkeeper", "Gambler", "Snake Charmer", "Monk", "Devil's Advocate", "Witch", "Cerenovus", "Pit-Hag", "Exorcist", "Lunatic", "Imp", "Zombuul", "Pukka", "Shabaloth", "Po", "Fang Gu", "No Dashii", "Vortox", "Vigormortis", "Lleech", "Moonchild", "Harlot", "Assassin", "Godfather", "Gossip", "Tinker", "Sage", "Professor", "Ravenkeeper", "Empath", "Fortune Teller", "Undertaker", "Dreamer", "Flowergirl", "Town Crier", "Oracle", "Seamstress", "Juggler", "Butler", "Spy", "Chambermaid", "Mathematician"];
// A token's leaves, along its top edge, as on a real token: the first night (left), a change to the game's setup (middle),
// the other nights (right)
const SETUP_CHARS = ["Drunk", "Lunatic"];
const leavesOf = role => { const c = CHAR[role]; if (!c) return null;
  return { first: FIRST_NIGHT.includes(role), setup: /\[[^\]]+\]/.test(c.text) || SETUP_CHARS.includes(role), other: OTHER_NIGHTS.includes(role) }; };
const LEAF = (x, y, rot, fill, ink) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1.3)"><path d="M0 -.6 C 5 2 5.6 8 .3 12.6 C -.2 12.9 -.5 12.9 -.6 12.5 C -5 8 -4.6 2.2 0 -.6 Z" fill="${fill}" stroke="${ink}" stroke-width=".8"/><path d="M0 .4 C .3 4 .2 8 -.1 11.6 M0 4.4 L 2.2 3 M0 7.2 L -2.2 5.6 M0 9.6 L 1.8 8.4" fill="none" stroke="${ink}" stroke-width=".5" opacity=".75"/><path d="M-1.6 2.6 C -2.6 4.6 -2.6 6.6 -1.8 8.4" fill="none" stroke="#fff" stroke-width=".7" opacity=".45"/></g>`;
function leavesSvg(role) {
  const L = leavesOf(role); if (!L || !(L.first || L.setup || L.other)) return "";
  const at = deg => { const r = deg * Math.PI / 180; return [50 + 47.5 * Math.sin(r), 50 - 47.5 * Math.cos(r)]; };
  const leaf = (deg, fill, ink) => { const [x, y] = at(deg); return LEAF(x.toFixed(1), y.toFixed(1), deg, fill, ink); };
  const tip = [L.first && "wakes on the first night", L.setup && "changes the setup", L.other && "wakes on other nights"].filter(Boolean).join(", ");
  return `<svg class="tf-leaves" viewBox="0 0 100 100" aria-hidden="true"><title>${tip}</title>${L.first ? leaf(-40, "#86b552", "#2f4a17") : ""}${L.setup ? leaf(0, "#e8a043", "#6b3a0c") : ""}${L.other ? leaf(40, "#86b552", "#2f4a17") : ""}</svg>`;
}
let tfN = 0;
// side "good" on an evil character (the Recluse who caught the Imp's star pass): its picture turns blue
function goodIcon(icon, role) {
  if (role === "Imp") return icon.replace("/imp.svg", "/imp-good.svg");
  return icon.includes('class="ri"') ? icon.replace('class="ri"', 'class="ri hue-tf"') : `<span class="hue hue-tf">${icon}</span>`;
}
function tokenFace(role, label, side) {
  const c0 = CHAR[role] || {}, c = side === "good" && c0.icon && alignOf(role) === "evil" ? { ...c0, icon: goodIcon(c0.icon, role) } : c0, name = label || role || "", id = "tfa" + (++tfN);
  // The name keeps to the bottom of the token (about 65° either side of the middle), so a long name stays clear of the picture:
  // (in this lettering, a letter is about .54 of the font size wide; W and M are wider, i, l, t and spaces narrower)
  const wide = [...name].reduce((n, ch) => n + (/[WMwm]/.test(ch) ? .8 : /[iljtfI' .\-]/.test(ch) ? .34 : .54), 0);
  const fs = Math.min(22, 90 / Math.max(1.6, wide)).toFixed(1);
  const safe = name.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  return `${leavesSvg(role)}${c.icon ? `<span class="ico tf-ico" aria-hidden="true">${c.icon}</span>` : ""}<svg class="tf-name" viewBox="0 0 100 100" role="img" aria-label="${safe}"><path id="${id}" d="M 8 50 A 42 42 0 0 0 92 50" fill="none"/><text font-size="${fs}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${safe}</textPath></text></svg>`;
}
const TEAMS = ["townsfolk", "outsider", "minion", "demon"];
const TEAM_LABEL = { townsfolk: "Townsfolk", outsider: "Outsiders", minion: "Minions", demon: "Demon", traveller: "Travellers" };
const TEAM_ONE = { townsfolk: "Townsfolk", outsider: "Outsider", minion: "Minion", demon: "Demon", traveller: "Traveller" };
const CHAR = {};
for (const sc of Object.values(SCRIPTS)) for (const t of TEAMS) for (const [name, icon, text] of sc.roles[t]) CHAR[name] = { name, icon, text, team: t, emoji: EMOJI[name] || icon };
for (const sc of Object.values(SCRIPTS)) for (const [name, icon, text] of sc.travellers || []) CHAR[name] = { name, icon, text, team: "traveller", emoji: EMOJI[name] || icon };
const teamOf = r => (CHAR[r] || {}).team || "townsfolk";
const alignOf = r => ["minion", "demon"].includes(teamOf(r)) ? "evil" : "good";
// Townsfolk / Outsiders / Minions / Demon by player count
const COMP = { 5: [3,0,1,1], 6: [3,1,1,1], 7: [5,0,1,1], 8: [5,1,1,1], 9: [5,2,1,1], 10: [7,0,2,1], 11: [7,1,2,1], 12: [7,2,2,1], 13: [9,0,3,1], 14: [9,1,3,1], 15: [9,2,3,1] };
// Characters who are shown something else when they draw
const SHOWN = { Drunk: "townsfolk", Lunatic: "demon", Marionette: "townsfolk" };
// The dawn news, once the Storyteller reveals who died: it fades in (once), and carries on smoothly when the screen redraws mid-fade.
// held(key) while it's waiting; news(key) gives the attributes for the revealed part (only if it was seen waiting, so a late joiner just sees it).
const dawnFx = { held: "", key: "", at: 0,
  hold(key) { this.held = key; this.key = ""; },
  news(key) {
    if (this.held !== key) return 'class="news"';
    if (this.key !== key) { this.key = key; this.at = Date.now(); }
    return `class="news fx" style="animation-delay:-${Date.now() - this.at}ms"`;
  } };
