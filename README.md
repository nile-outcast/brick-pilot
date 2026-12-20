# BrickPilot

Мобильный пульт для конструктора Robo Master STEAM (клон LEGO WeDo 2.0, протокол LPF2).
React Native (bare CLI) + TypeScript, только Android. Управление моторами по BLE:
удержание кнопок «Вперёд»/«Назад», слайдер мощности, автоопределение портов.

## Требования

- Node.js 22.11+ (проверено на Node 24);
- JDK 17 (проверено на Zulu 17);
- Android SDK с buildTools 37.0.0, NDK 28.2.13676358;
- Android-устройство с поддержкой BLE (Android 7.0+, API 24) и включённой отладкой по USB.

Проект собирается только под Android; iOS не поддерживается и не проверяется.

## Запуск

```sh
npm install
npm start           # Metro
npm run android     # сборка и запуск debug на подключённом устройстве
```

Если Gradle не видит JDK 17, задайте путь явно:

```sh
JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home npm run android
```

После изменений в `babel.config.js`, `tsconfig.json` или `jest.config.js` перезапустите
Metro с очисткой кеша: `npm start -- --reset-cache`.

Если Metro не стартует с `EADDRINUSE: address already in use :::8081`, значит предыдущий
сервер не завершился — `npm run start:fresh` остановит его и поднимет новый.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm start` | Metro |
| `npm run start:fresh` | перезапуск Metro: освобождает порт 8081 и поднимает сервер заново |
| `npm run android` | сборка и запуск debug на устройстве |
| `npm run ts-check` | `tsc --noEmit` |
| `npm run lint` / `npm run lint:fix` | ESLint |
| `npm test` | Jest |

## Документация

- [docs/lpf2-protocol.md](docs/lpf2-protocol.md) — справочник протокола LPF2 / WeDo 2.0:
  UUID, форматы команд, сенсоры, уведомления. **Источник истины по протоколу.**
- [docs/architecture.md](docs/architecture.md) — слои, поток данных, тайминги моторов,
  сборка под Android, грабли и таблица «возможность протокола → статус в BrickPilot».
- [.kodarules](.kodarules) — правила кода проекта (типы, импорты, структура, команды).

Перед правками BLE-транспорта, протокола или управления моторами читайте оба
документа из `docs/`: справочник описывает возможности хаба, архитектурный —
как они реализованы сейчас.

## Как это работает

Приложение — пульт: кнопки «Вперёд»/«Назад» работают на удержание, мощность задаётся
слайдером. Порты с моторами определяются автоматически по уведомлениям Port Type;
если моторов два, команда отправляется на оба. При отпускании кнопки, потере
соединения или сворачивании приложения мотор останавливается.

