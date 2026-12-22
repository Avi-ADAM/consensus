# הסרטון

סרטון אנכי של 45 שניות. המסכים בו צולמו מהאתר עצמו.

1. מצלמים מחדש את המסכים (אחרי שינוי בעיצוב): `node scripts/sim/dev.mjs` במסוף אחד, ו-`node scripts/sim/walkthrough.mjs --replay --film` במסוף שני. התמונות נשמרות ב-`promo/public`.
2. מתוך התיקייה `promo`: `npm install`, ואז `npm run render`. הסרטון נשמר ב-`promo/out`.

הטקסטים והתזמון נמצאים ב-`src/Promo.tsx`. לתצוגה חיה: `npm run studio`.
