# ZRNO — demo-сайт выдуманной кофейни

- `index.html`, `style.css` — страница (SK/UA).
- `src/app.js` — код: фото террасы (день/вечер по времени посетителя), 3D-чашка, выбор напитков (three.js, модели собраны кодом).
- `app.min.js` — собранный файл: `esbuild src/app.js --bundle --minify --format=esm --outfile=app.min.js` (нужен пакет three).
- `img/terrace.jpg` — фото от Max. Источник и лицензию проверить перед публикацией на сайте.
- Координаты ламп и свечей на фото — `PHOTO` в `src/app.js`.
