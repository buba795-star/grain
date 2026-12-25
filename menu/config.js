/* НАСТРОЙКИ КОФЕЙНИ. Всё, что меняется при переделке под другую кофейню, лежит здесь.
   Меняйте только текст внутри кавычек. */
window.CONFIG = {
  // Ссылка на Google Таблицу в формате CSV (см. Инструкцию). Пока пусто — меню берётся из menu.js
  sheetUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQuIUR42Bdu-n9mtDi_baO-J-qfEp7ENv88DUUTuKLRx3Ir6pzeeur8LH5PP_CtMyu0_qe4lddXGRf_/pub?output=csv',

  // Адрес готового меню: из него делается QR-код на табличке
  url: 'https://buba795-star.github.io/grain/menu/',

  name: 'GRAIN',
  tagline: 'Specialty-кав’ярня у Дніпрі',
  currency: 'грн',
  note: 'Рослинне молоко (вівсяне, мигдальне, кокосове) +25 грн.',

  wifiName: 'Grain Guest',
  wifiPassword: 'zerno2026',
  address: 'м. Дніпро, вул. Кавових Зерен, 7',
  hours: 'Щодня 08:00–21:00',
  phone: '+38 (000) 000-12-34',
  instagram: 'grain.dnipro',
  instagramUrl: '',   // пусто = просто текст, без ссылки (кофейня вымышленная)

  footer: 'Демонстраційний проєкт для портфоліо. Кав’ярня та контакти вигадані.',

  colors: {
    bg: '#F4EDE3',      // фон
    card: '#FBF7F0',    // фон карточек
    text: '#2B1D16',    // текст и тёмные блоки
    muted: '#6F5B4C',   // описания
    accent: '#A04C28'   // цены, метки, кнопки
  }
};
