# MontajHub

Статический сайт для поиска материалов для видеомонтажа: видео/футажи, фото,
музыка и звуковые эффекты. Поиск идёт напрямую через официальные API
бесплатных стоков — сайт не хранит и не раздаёт чужие файлы, только показывает
превью и ссылку на скачивание с оригинального источника.

Источники:
- Видео и фото — [Pexels](https://www.pexels.com/api/), [Pixabay](https://pixabay.com/api/docs/)
- Музыка — [Jamendo](https://devportal.jamendo.com/)
- Звуковые эффекты — [Freesound](https://freesound.org/apiv2/apply/)

Плюс кнопка «Не нашёл? 🔎 Поискать в Google» — открывает окно с обычным
веб-поиском (через Google Custom Search API) на случай, если нужного
материала нет ни в одном из источников выше.

## Настройка

1. Скопируйте `config.example.js` в `config.js` (уже создан, просто впишите ключи).
2. Получите бесплатные API-ключи (регистрация на каждом сервисе, пара минут):
   - Pexels: https://www.pexels.com/api/ → "Get Started"
   - Pixabay: https://pixabay.com/api/docs/ (нужен аккаунт на pixabay.com)
   - Freesound: https://freesound.org/apiv2/apply/
   - Jamendo: https://devportal.jamendo.com/ → "Create an application", нужен `client_id`
   - Google (для кнопки «Не нашёл?»), бесплатно 100 запросов/день:
     - `GOOGLE_API_KEY`: https://console.cloud.google.com/apis/credentials — создать проект,
       Create Credentials → API key, включить "Custom Search API" в библиотеке API
     - `GOOGLE_CX`: https://programmablesearchengine.google.com/ → Add → в "Sites to search"
       поставить `*` и включить "Search the entire web"
3. Вставьте ключи в `config.js`.
4. Откройте `index.html` в браузере (или запустите любой статический сервер,
   например `npx serve .`).

Можно вписать не все ключи — вкладки, для которых ключ не задан, просто
покажут предупреждение при поиске, остальные будут работать.

## Важно про лицензии

Каждый файл распространяется на условиях лицензии своей площадки. Перед
использованием в коммерческом проекте проверяйте условия конкретного трека/
футажа на сайте-источнике (кнопка «Источник» на карточке).

## Деплой на Render

Сайт настроен как Static Site через `render.yaml` (Blueprint). Ключи API не
хранятся в репозитории — на Render они задаются как переменные окружения, а
`build-config.js` генерирует из них `config.js` во время сборки.

1. Создайте репозиторий на GitHub и запушьте в него содержимое этой папки:
   ```bash
   git remote add origin <URL вашего репозитория>
   git push -u origin main
   ```
2. В [dashboard.render.com](https://dashboard.render.com) → **New** → **Blueprint**,
   выберите этот репозиторий — Render подхватит `render.yaml` автоматически.
3. При первом деплое Render спросит значения переменных окружения
   (`PEXELS_API_KEY`, `PIXABAY_API_KEY`, `FREESOUND_API_KEY`,
   `JAMENDO_CLIENT_ID`, `GOOGLE_API_KEY`, `GOOGLE_CX`) — впишите свои ключи
   там же в дашборде.
4. Если вместо этого хотите заменить старый сервис `hisobotlar-backend`:
   зайдите в его настройки на Render → **Delete Web Service**, затем создайте
   новый Blueprint, как в шаге 2.
