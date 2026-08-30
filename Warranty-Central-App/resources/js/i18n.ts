import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import translationEN from './locales/en.json';
import translationVI from './locales/vi.json';

// Cấu hình các bộ từ điển
const resources = {
  en: {
    translation: translationEN
  },
  vi: {
    translation: translationVI
  }
};

// Khởi tạo i18next
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'vi', // Ngôn ngữ mặc định
    fallbackLng: 'en', // Nếu không tìm thấy từ tiếng việt, dùng tiếng anh thay thế
    interpolation: {
      escapeValue: false // React đã tự động chống XSS
    }
  });

export default i18n;
