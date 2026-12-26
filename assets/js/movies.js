/*
  A filmeket a weboldal automatikusan beolvassa a videos/ mappából.
  A fájlnevek lesznek a filmcímek (pl. Vissza_a_jovobe.mp4 -> Vissza a jovobe).
  Opcionális borító: images/posters/<videó-fájl neve> (pl. Vissza_a_jovobe.jpg).
*/
let movies = [];

const categories = [
  { name: "Akció", icon: "⚡", description: "Pörgős kalandok" },
  { name: "Vígjáték", icon: "☻", description: "Nevetés mindenekelőtt" },
  { name: "Horror", icon: "☾", description: "Ború és borzongás" },
  { name: "Sci-Fi", icon: "✧", description: "Más világok" },
  { name: "Dráma", icon: "◈", description: "Erős történetek" },
  { name: "Thriller", icon: "⌁", description: "Feszültség a végéig" },
  { name: "Kaland", icon: "➶", description: "Nagy utazások" },
  { name: "Animáció", icon: "✿", description: "Minden korosztálynak" },
  { name: "Romantikus", icon: "♡", description: "Szívből jövő történetek" },
  { name: "Dokumentum", icon: "◎", description: "Valós történetek" },
  { name: "Fantasy", icon: "✦", description: "Varázslatos világok" },
  { name: "Egyéb", icon: "＋", description: "Minden más" }
];
