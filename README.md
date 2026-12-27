# FILM-WEB

Csak olyan filmet tölts fel, amelynek közzétételére jogosult vagy. Az oldal nézői felülete nem jelszavas: aki ismeri a címet, nézheti.
**A projekt nincs tesztelve.**

## Felépítés
- `server/`: Node.js backend (Drive, TMDB, videótovábbítás, admin), külső csomag nélkül
- `public/`: frontend

## 1. Google beállítás
1. console.cloud.google.com → új projekt.
2. APIs & Services → Library → **Google Drive API** → Enable.
3. IAM & Admin → Service Accounts → Create service account → Keys → Add key → JSON.
4. A Drive-ban hozd létre a `FILMEK` mappát, és oszd meg a service account e-mail címével (**Megtekintő**).
5. Mappaazonosító: a mappa címében a `/folders/` utáni rész.

A service account OAuth 2.0-t használ, ezért nem kell hozzájárulási képernyő és felhasználói bejelentkezés.

## 2. Helyi indítás
1. Telepíts Node.js 20.12-t vagy újabbat.
2. Másold a `.env.example` fájlt `.env` néven, és töltsd ki. A `client_email` és `private_key` a JSON-kulcsból jön (a `\n` jelek maradjanak).
3. `npm start`, majd nyisd meg: http://localhost:3000

A `.env` és a JSON-kulcs soha ne kerüljön GitHubra.

## 3. GitHub és publikálás (Render)
1. Új (lehetőleg privát) GitHub-repó, majd: `git init && git add . && git commit -m film-web && git branch -M main && git remote add origin <URL> && git push -u origin main`
2. render.com → New → Web Service → a repó. Build: `npm install`, Start: `npm start`, csomag: Free.
3. Environment: add meg a `.env` változóit (a PORT nem kell). A privát kulcsot idézőjelek nélkül illeszd be.

Az ingyenes csomagnak korlátai vannak (elalvás, adatforgalom, nem tartós lemez): ellenőrizd a Render aktuális feltételeit. Minden videóadat átmegy a szerveren, ezért sok nézésnél a forgalmi keret elfogyhat. Az adminban mentett mappaazonosító és kategóriák újraindításkor elveszhetnek, a `DRIVE_FOLDER_ID` megmarad. GitHub Pages nem elég, mert a backend kötelező.

## Fájlnevek és formátumok
`A nagy kaland (2025).mp4` → cím: A nagy kaland, év: 2025. Az almappákat nem olvassa.

| Formátum | Böngészőben |
|---|---|
| MP4 (H.264 + AAC) | ajánlott |
| WebM | a legtöbb böngészőben megy |
| MOV | a kodektől függ |
| MKV | bizonytalan, gyakran nem megy |
| AVI | általában nem megy |

Nincs átkódolás. Átalakítás: `ffmpeg -i film.mkv -c:v libx264 -c:a aac -movflags +faststart film.mp4`

## Streaming
A backend a Drive API `alt=media` végpontját hívja, és továbbadja a HTTP Range fejlécet, így lehet tekerni. A Drive-nak vannak letöltési kvótái: sok nézésnél egy fájl átmenetileg blokkolódhat. A nagyon nagy, nagy bitrátájú fájlok akadozhatnak.

## TMDB (nem kötelező)
themoviedb.org → Settings → API → kulcs a `TMDB_API_KEY` változóba. Nélküle alapborító van, és a műfajsorokhoz az adminban kell kategóriát adni. A felhasználásnál tartsd be a TMDB feltételeit, a forrásmegjelölést is.

## Ellenőrző lista (neked)
Indulás, Drive-kapcsolat az adminban, új és törölt film (kb. 1 perc után, oldalfrissítéssel), lejátszás és tekerés, mobilnézet, hibás jelszó, AVI-fájl hibaüzenete.
