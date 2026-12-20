# Ayah & Every Day

A quiet, bilingual (English / Arabic) browser companion for reading the Quran, studying Tafsir, reflecting, and tracking a personal reading journey.

## Run

Serve this folder and open it in a browser, for example:

```
python -m http.server 8000
```

then visit `http://localhost:8000`. An internet connection is required for the Quran text, Tafsir, and web fonts.

## Pages

- **Home**: verse of the day (rotates daily) and shortcuts.
- **Read**: any of the 114 surahs in Arabic (Uthmani script), English (Clear Quran by Talal Itani), or both; adjustable Arabic text size; save verses; mark surahs read. A second tab shows the supplied PDF edition.
- **Tafsir**: pick a surah, verse, and book. Arabic: Al-Muyassar, al-Saadi, Ibn Kathir, al-Jalalayn, al-Qurtubi, al-Baghawi, al-Waseet. English: Ibn Kathir, Maarif-ul-Quran, al-Jalalayn.
- **Explore**: six themes, each with a reflection prompt and verses to read in context.
- **Journal**: reflections, optionally linked to a verse (e.g. `2:255`) or PDF page.
- **Saved**: saved verses and PDF pages.
- **Journey**: surahs and PDF pages marked read, plus a page goal.

## Language and theme

The **English / العربية** button switches the whole interface (including right-to-left layout), the default reading view (Arabic text in Arabic mode) and the default Tafsir book. The moon/sun button switches between dark and light themes; the first visit follows your system setting. Both choices are remembered.

## Data and privacy

Bookmarks, progress, goals, and journal entries are stored locally in the current browser (`localStorage`). They are not synced or backed up, and clearing browser data removes them. Verse and Tafsir requests go to public APIs and send only the surah/verse being viewed.

## Sources and licences

- Arabic text and the Itani translation: [AlQuran Cloud API](https://alquran.cloud/api) (Arabic text from the Tanzil project).
- Tafsir: AlQuran Cloud and the [Tafsir API by spa5k](https://github.com/spa5k/tafsir_api) via jsDelivr.
- The Clear Quran translation (Talal Itani, ClearQuran) is licensed under Creative Commons Attribution, No Derivatives; the PDF edition and `license.txt` are included unchanged. Text is displayed verbatim with attribution. Check each source's own terms before redistributing or building on this app.
- Tafsir books are scholarly commentary, not Quranic text; the app labels them separately.

## Files

`index.html`, `styles.css`, `app.js` (app logic), `i18n.js` (Arabic strings and dynamic English strings), `surahs.js` (surah index).

## Mobile app and daily Ayah

The project is an installable Progressive Web App (PWA). On a supported mobile browser, open the app over HTTPS and choose **Install app** / **Add to Home Screen**. The mobile layout includes a fixed bottom navigation bar, a daily Ayah card, saved verses, and a Tafsir bottom sheet that opens without leaving the reader.

The **daily reminder** card lets the user choose a time and request notification permission. The app uses scheduled notification triggers where the browser supports them, Periodic Background Sync as a second option, and a foreground timer while the app is open. Web push delivered by a server can be added later if exact, indefinite closed-app delivery is required. Current browser and operating-system policies still determine whether a background PWA notification is delivered.

## Tafsir sources

In-app commentary is loaded from AlQuran Cloud and the spa5k Tafsir API. The Tafsir sheet also provides an attributed external link to **Al-Mizan in the Tafsir of the Qur'an, volume 1** in the Madrasat al-Wahy reader: <https://madrasatalwahy.org/Document/Book/Details/10113/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D9%85%D9%8A%D8%B2%D8%A7%D9%86-%D8%AC1?page=1>.

Al-Mizan is not copied, scraped, or redistributed by this project; the app opens the original publisher page in a new tab. Before embedding more pages or downloads from that source, confirm reuse permission with the publisher.

## Mobile/PWA files

- `manifest.webmanifest`: install metadata and app shortcuts.
- `sw.js`: offline shell, notification click handling, and best-effort background reminders.
- `mobile-app.css`: bottom navigation, daily Ayah card, reminder settings, and Tafsir sheet.
- `icons/app-icon.svg`: installable app icon.
