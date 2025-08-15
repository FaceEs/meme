
# MemeDate Mobile App

Мобильное приложение MemeDate для Android и iOS, созданное с использованием React Native и Expo.

## Установка и запуск

1. Установите зависимости:
```bash
cd mobile
npm install
```

2. Установите Expo CLI глобально:
```bash
npm install -g @expo/cli
```

3. Запустите проект:
```bash
npm start
```

4. Для запуска на конкретной платформе:
```bash
# Android
npm run android

# iOS (только на macOS)
npm run ios

# Web
npm run web
```

## Сборка для продакшена

### Android (APK)
```bash
expo build:android
```

### iOS (требует Apple Developer Account)
```bash
expo build:ios
```

## Функциональность

- ✅ Просмотр и лайки мемов (поддержка видео)
- ✅ Поиск пар с учетом геолокации и предпочтений
- ✅ Анонимный чат с таймером
- ✅ Настройки профиля и предпочтений поиска
- ✅ Геолокация (обновление каждую минуту)
- ✅ Поддержка Android и iOS

## Архитектура

- **React Native** + **Expo** для кроссплатформенной разработки
- **React Navigation** для навигации
- **Expo Location** для геолокации
- **Expo AV** для воспроизведения видео
- **TanStack Query** для управления состоянием и запросами

## Конфигурация API

Обновите `API_BASE` в файлах экранов на ваш Replit URL:
```typescript
const API_BASE = 'https://your-replit-url.repl.co/api';
```
