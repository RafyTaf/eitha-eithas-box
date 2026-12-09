const Guilty = require('./guilty');
const Hell = require('./hell');
const Money = require('./money');
const Sell = require('./sell');
const Under = require('./under');
const Heist = require('./heist');
const meta = [
  { id: 'guilty', title: 'Guilty as Fuck', tagline: 'Courtroom chaos. Accuse, defend, object.', color: '#ff3b5c', time: '15 min' },
  { id: 'hell', title: "Nithin's House of Hell", tagline: 'Survive the rooms. Sabotage your friends.', color: '#ff6a1a', time: '15 min' },
  { id: 'money', title: 'Financially Irresponsible', tagline: 'Auctions, investments, betrayal.', color: '#3dff8b', time: '15 min' },
  { id: 'sell', title: 'Sell Me This Shit', tagline: 'Invent trash. Draw logos. Get funded.', color: '#33d6ff', time: '20 min' },
  { id: 'under', title: 'Undercover Bitch', tagline: 'One of you is lying. Find her.', color: '#c64bff', time: '15 min' },
  { id: 'heist', title: "Potato's Heist", tagline: 'Rob the place. Rob your friends.', color: '#ffc93c', time: '12 min' },
];
module.exports = { meta, byId: { guilty: Guilty, hell: Hell, money: Money, sell: Sell, under: Under, heist: Heist } };
