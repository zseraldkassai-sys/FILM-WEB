# OSZI FILMEK MAMÁNAK — filmes weboldal

Statikus HTML/CSS/JavaScript weboldal, amely közvetlenül hostolható GitHub Pages-en. Nincs szükség szerverre, adatbázisra vagy buildelésre.

## Mappastruktúra

```text
filmstar/
├── index.html
├── README.md
├── assets/
│   ├── css/style.css
│   └── js/
│       ├── app.js
│       └── movies.js
├── images/
│   ├── hero-cinema.jpg
│   └── posters/
└── videos/
```

## Új film hozzáadása — automatikusan

1. Másold a videófájlt a `videos/` mappába (MP4, WebM, OGG, MOV vagy M4V).
2. Töltsd fel a módosított mappát a GitHub repository-ba.
3. Frissítsd a weboldalt: a film automatikusan megjelenik a listában és a felső mozgó sávban.

A film címe a fájlnévből készül: például `Vissza_a_jovobe.mp4` → `Vissza a jovobe`. Opcionális borítót az `images/posters/` mappába tehetsz, a videóval azonos néven és `.jpg` kiterjesztéssel. A videók alapértelmezett kategóriája „Egyéb”.

**Fontos:** GitHub Pages esetén az oldal a GitHub API segítségével olvassa ki a repository `videos/` mappájának fájllistáját. A GitHub API nyilvános repository esetén működik bejelentkezés nélkül. Egy egyszerű böngészős weboldal önmagában nem tudja felsorolni egy tárhelymappa tartalmát. Ha egyedi domaint használsz, készíts a `videos/` mappába egy `index.json` fájlt, amely a videófájlnevek listáját tartalmazza, például: `["film1.mp4", "film2.mp4"]`.

## GitHub Pages telepítése

1. Hozz létre egy GitHub repository-t.
2. Töltsd fel a projekt összes fájlját és mappáját a repository gyökerébe.
3. A repository-ban nyisd meg: **Settings → Pages**.
4. A **Build and deployment** résznél válaszd a **Deploy from a branch** lehetőséget.
5. Branch: `main`, mappa: `/ (root)`, majd **Save**.
6. Néhány perc múlva a GitHub Pages megadja az oldal címét.

## Fontos tudnivalók a GitHub Pagesről

- A GitHub Pages statikus tárhely: az oldal tartalma minden látogató számára nyilvános.
- A repository-ba feltöltött videók a tárhely- és fájlméretkorlátok miatt nem ideálisak nagy filmekhez. Nagy videókat inkább külső tárhelyen tárolj, és a `video` mezőben add meg a videó elérési URL-jét.
- A feltöltött fájlok nem kapnak automatikus adminfelületet: a filmek hozzáadása a `movies.js` szerkesztésével és a fájlok GitHubra feltöltésével történik.
- Csak olyan filmeket és videókat tegyél közzé, amelyek terjesztésére és megosztására jogosult vagy.
