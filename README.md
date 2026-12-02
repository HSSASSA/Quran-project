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
