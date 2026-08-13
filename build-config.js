// Запускается на Render (buildCommand) перед публикацией статического сайта.
// Берёт ключи из переменных окружения Render и генерирует config.js,
// чтобы сами ключи не хранились в git-репозитории.
const fs = require("fs");

const config = {
  PEXELS_API_KEY: process.env.PEXELS_API_KEY || "",
  PIXABAY_API_KEY: process.env.PIXABAY_API_KEY || "",
  FREESOUND_API_KEY: process.env.FREESOUND_API_KEY || "",
  JAMENDO_CLIENT_ID: process.env.JAMENDO_CLIENT_ID || "",
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || "",
  GOOGLE_CX: process.env.GOOGLE_CX || "",
};

const content = `window.CONFIG = ${JSON.stringify(config, null, 2)};\n`;
fs.writeFileSync("config.js", content);
console.log("config.js сгенерирован из переменных окружения.");
