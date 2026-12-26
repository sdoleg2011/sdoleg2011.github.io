// Everything the site says. A new game: add a record here and a square icon assets/icons/<id>.jpg, and it hangs on the
// last board. If it should also get a room of its own, add assets/games/<id>.mp4, <id>-0.jpg ... <id>-4.jpg and its decor in rooms.js.

const play = id => `https://www.roblox.com/games/${id}`

export const GAMES = [
  {
    id: 'go', name: 'Go Fast, Smash Giants!', url: play(84803941208632),
    text: 'Put a car together from parts and drive it straight into giant zombies. Every land ends with a giant, and every giant needs more speed than the one before.',
    facts: [['6', 'giants, each with its own land'], ['3,000 km/h', 'to break the last one'], ['8', 'players on a server']],
    shots: ['Chasing the zombie king through a purple city', '5,783 km/h in Bone Canyon', 'Saws out on Frozen Lake', 'The zombie toad in Toxic Swamp'],
  },
  {
    id: 'ant', name: 'Ant Wars: Conquer the Map', url: play('82486642779238/Ant-Wars-Conquer-the-Map'),
    text: 'A real-time strategy on one shared forest floor. Colonies of players and bots spread over the same map, make pacts and break them.',
    facts: [['28', 'colonies on one map'], ['60%', 'of the land wins the round'], ['12 min', 'is the longest round']],
    shots: ['A small colony in the first minute', 'Twenty-eight colonies share the map', 'The red colony takes the middle', 'Two empires meet at the border'],
  },
  {
    id: 'grow', name: 'Grow An Empire', url: play(137948373361197),
    text: 'A kingdom builder on hexes. One hut grows into a castle, armies march, ages change. First commit on 21 December, public release on 23 December.',
    facts: [['2 days', 'from first commit to release'], ['6', 'ages'], ['37', 'quests']],
    shots: ['The capital with a blue castle', 'A siege at the city wall', 'The old king', 'The Red Baron faces the king'],
  },
  {
    id: 'clean', name: 'Clean a Planet!', url: play(97687356352548),
    text: 'Suck up the trash until grass, trees and a rainbow come back, then fly the rocket to the next planet. Upgrades, pets, rebirths and timed events.',
    facts: [['8', 'handmade planets, then endless ones'], ['9', 'pets'], ['12', 'players on a server']],
    shots: ['Life is back on the first planet', 'On the way to the next planet', 'The base with the rocket', 'A meteor shower'],
  },
  {
    id: 'desk', name: 'Desk Derby', url: play(83116450803772),
    text: 'Toy cars push each other off a desk. Every hit knocks parts off, every car has its own ability, and phone and PC get their own controls.',
    facts: [['50', 'toy cars'], ['3', 'arenas: classroom, kitchen, office'], ['2 min', 'rounds']],
    shots: ['Two toy cars side by side', 'The kitchen table', 'The office desk', 'The classroom'],
  },
]

export const ABOUT = {
  title: 'Your game could be next',
  text: [
    'I build complete Roblox games, fast: gameplay, map, UI, saving, Robux shop. I test every build in Studio.',
    'I have been in game development for about a year, first with Rust and Minecraft projects, now with Roblox. I agree on the scope first, show a test build early and answer by text.',
  ],
}

// Discord has no public address for a username, so the button copies it. Gmail opens the mail program and copies the address
// too: many computers have no mail program.
export const CONTACTS = [
  { id: 'discord', name: 'Discord', value: 'sambler' },
  { id: 'telegram', name: 'Telegram', value: '@samblers', url: 'https://t.me/samblers' },
  { id: 'instagram', name: 'Instagram', value: 'sambler3d', url: 'https://www.instagram.com/sambler3d' },
  { id: 'gmail', name: 'Gmail', value: 'sdoleg2011@gmail.com', url: 'mailto:sdoleg2011@gmail.com' },
  { id: 'roport', name: 'Roport', value: 'Samblerss', url: 'https://roport.lol/Samblerss' },
]
