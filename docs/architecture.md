# Архитектура BrickPilot

Документ описывает устройство приложения: слои, поток данных, тайминги, сборку под
Android и известные грабли. Справочник по протоколу хаба — отдельно, в
[`lpf2-protocol.md`](./lpf2-protocol.md); он является источником истины по протоколу,
этот документ — по коду.

## Что это

BrickPilot — пульт радиоуправления для конструктора Robo Master STEAM (клон LEGO
WeDo 2.0, протокол LPF2). Приложение подключается к хабу по BLE, определяет, на
какие порты подключены моторы, и передаёт команды мощности при удержании кнопок
«Вперёд»/«Назад» с регулируемой мощностью либо с джойстика, где направление и
мощность задаются одним движением.

Один экран, без навигации.

## Стек

| Слой | Технология |
| --- | --- |
| UI | React 19, React Native 0.89 (bare CLI) |
| Состояние | Zustand 5 |
| BLE | react-native-ble-plx 3 |
| Типы | TypeScript 6, `erasableSyntaxOnly`, `typescript-extended-types` |
| Тесты | Jest |
| Платформа | только Android (minSdk 24, compile/target 37) |

## Структура

```
App.tsx                     вход, провайдеры, корневой экран
src/
  screens/
    ControlScreen/
      ControlScreen.tsx     сборка экрана: статус хаба + поиск или управление мотором
      components/           HubStatusBar, HubSearchPanel, MotorControlPanel,
                            MotorPortsBadge, PowerSlider, DriveButtons,
                            ControlModeSwitch, DriveJoystick
      index.ts              публичный вход
  features/
    hub-connection/
      model/hubActions.ts   сканирование/подключение с проверкой разрешений
      index.ts              публичный вход (стор + действия)
    motor-control/
      model/
        MotorController.ts  чистая логика (без BLE и таймеров)
        MotorService.ts     контрольный цикл, таймеры, очередь отправки
        motorStore.ts       состояние для UI
        motorActions.ts     синглтон сервиса + действия для UI
        joystickPower.ts    offset джойстика → знаковая мощность
      index.ts              публичный вход
  shared/
    ble/                    WedoBleClient, hubStore, permissions, types
    lpf2/                   protocol.ts (UUID, команды), portType.ts (парсер портов)
    config/constants.ts     тайминги и лимиты
    ui/                     Screen, Button
```

Правила слоёв: `screens → features → shared`, обратные и cross-imports запрещены.
Между слоями — только алиас `@/`; внутри слайса — относительные пути, в том числе
вверх по каталогу (`../`) в пределах слайса. Импорт из фичи только через её `index.ts`.
Компоненты экрана читают сторы селекторами и вызывают `*Actions` напрямую: данные и
действия не пробрасываются через родителя пропсами. Подробнее — в `.kodarules`.

## Поток данных

```
UI (компоненты экрана)
  │  читают селекторами
  ├── useHubStore   ── status, devices, motorPorts
  └── useMotorStore ── power, direction, controlMode
  │
  │  вызывают действия
  ├── hubActions.scan/connect/disconnect
  └── motorActions.setPower/startForward/startBackward/stop/drive/setControlMode
        │
        ▼
   MotorService (вне React, синглтон)
     ├── MotorController  — чистая логика: ramp, throttle, reverse pause
     ├── таймеры 50 мс / 250 мс
     ├── очередь отправки (latest wins) + до 3 попыток
     └── MotorTransport.send(power)
           │
           ▼
   WedoBleClient (транспорт)
     ├── scan / connect / discover / subscriptions
     ├── Port Type → motorPorts в hubStore
     └── запись Output Command в BLE
           │
           ▼
        Хаб LPF2 ──► моторы
```

Ключевое правило: **источник истины для UI — Zustand-сторы**. Сервисы вне React
пишут в сторы через сеттеры (`setHubStatus`, `setMotorPower`, ...), компоненты
читают их селекторами. Состояние не дублируется в `useState`.

Экран собирает три части по статусу хаба: `HubStatusBar` (вверху, всегда) показывает
статус подключения и кнопку «Отключиться» при `ready`; при `ready` ниже рендерится
`MotorControlPanel` (строка `MotorPortsBadge` с переключателем «Кнопки | Джойстик»,
а при найденных моторах — элементы выбранного режима: `PowerSlider` и `DriveButtons`
либо `DriveJoystick`), иначе — `HubSearchPanel` с кнопкой «Найти хаб», списком
найденных хабов и кнопкой «Остановить поиск». Смена режима останавливает мотор.
`ControlScreen` передаёт компонентам только признак `ready` через ветвление: сами
компоненты читают сторы и вызывают действия фич, пропсов у них нет.

## Состояние

### `hubStore` (`src/shared/ble/hubStore.ts`)

| Поле | Тип | Смысл |
| --- | --- | --- |
| `status` | `HubStatus` | `idle`, `bluetooth_off`, `permission_denied`, `scanning`, `connecting`, `ready`, `error` |
| `devices` | `Array<HubDevice>` | найденные хабы |
| `motorPorts` | `Array<number>` | обнаруженные порты с моторами |

Сеттеры не создают новый стейт, если значение не изменилось (важно для лишних
ре-рендеров).

### `motorStore` (`src/features/motor-control/model/motorStore.ts`)

| Поле | Тип | Смысл |
| --- | --- | --- |
| `power` | `number` | мощность со слайдера, 20–100 |
| `direction` | `MotorDirection` | `forward`, `backward`, `stopped` |
| `controlMode` | `MotorControlMode` | выбранный режим управления: `buttons` или `joystick` |

## Управление моторами

### `MotorController` — чистая логика

Без BLE и таймеров, все методы принимают `now` (мс), поэтому тестируется
детерминированно.

- `setDirection(direction, power, now)` — задаёт направление и целевую мощность;
  при смене направления на ходу запускает паузу реверса.
- `tick(now)` — один шаг: троттлинг, ramp к целевой мощности, возврат знаковой
  мощности или `null`, если отправлять нечего.
- `getSignedPower()` — мощность со знаком направления.
- `markSent(power)`, `isRunning()`, `isReversePaused(now)`, `reset()`.

Направление кодируется знаком: положительная мощность — вперёд, отрицательная —
назад (см. `lpf2-protocol.md`, раздел «Мотор»).

### `MotorService` — контрольный цикл

- **Тик 50 мс** (`TICK_INTERVAL`): ramp и отправка только при изменении мощности.
  Это ограничивает поток ~20 командами в секунду.
- **Heartbeat 250 мс** (`HEARTBEAT_INTERVAL`): повтор текущей мощности, пока мотор
  работает — хаб останавливает мотор, если перестать слать команды.
- **Пауза реверса 250 мс** (`REVERSE_PAUSE`): при смене направления сначала
  отправляется стоп, затем мощность набирается в новом направлении.
- **Ramp 25** (`RAMP_STEP`): мощность меняется ступенями, без резких скачков.
- **Минимальная мощность 20** (`MIN_POWER`): ниже мотор не идёт, поэтому слайдер,
  кнопки и джойстик не отправляют мощность меньше этой; ноль остаётся только
  командой остановки и плавного торможения.
- **Очередь отправки**: хранится только последнее значение (`pending`), промежуточные
  ступени ramp схлопываются; после `await` подхватывается более свежее значение.
- **Повторы**: одна команда отправляется до 3 раз (`MAX_SEND_ATTEMPTS`), потому что
  потерянная команда «стоп» — самая опасная.
- **Сброс при потере хаба**: подписка на переход `ready → не ready` сбрасывает
  контроллер и переводит UI в `stopped`.
- **Сворачивание приложения**: `AppState` → `stop()` при неактивном состоянии.

`stop()` всегда отправляет ноль, даже если мотор уже стоял.

### Джойстик

`DriveJoystick` — горизонтальная дорожка: центр — стоп, вправо — вперёд, влево —
назад, величина отклонения задаёт мощность. `getJoystickPower` из
`src/features/motor-control/model/joystickPower.ts` переводит offset (-1..1) в знаковую
мощность (-100..100): мёртвая зона ±5 % (`JOYSTICK_DEAD_ZONE`) даёт 0, за её
пределами мощность начинается с минимальной (`MIN_POWER` = 20), линейно растёт до
`MAX_POWER` и округляется до `POWER_STEP` = 5.

`motorActions.drive(signedPower)` → `MotorService.drive`: знак задаёт направление,
модуль — целевую мощность (при необходимости поднимается до `MIN_POWER`);
`motorStore.power` (слайдер) при этом не меняется. Ноль направление не сбрасывает —
мощность плавно снижается до нуля, поэтому быстрый перевод джойстика через центр в
другую сторону проходит штатную паузу реверса 250 мс. `stop()` вызывается только
при отпускании пальца.

### Ограничения запуска

Моторы доступны, только когда `status === 'ready'` и `motorPorts.length > 0`.
`MotorService.startDirection` дополнительно проверяет `transport.isReady()`.

## Транспорт BLE — `WedoBleClient`

Синглтон (`getWedoClient()`), руки не в React.

- **Сканирование** — по всем устройствам, локальный фильтр по имени
  (`lpf2`, `wedo`, `u0001`). Имя ненадёжно (см. протокол), но advertising-UUID в
  ble-plx-фильтр не пробрасывается без дублирования нативного кода.
- **Соединение** — таймаут 10 с, затем `discoverAllServicesAndCharacteristics`,
  на Android запрашивается `ConnectionPriority.High`.
- **Характеристики** — Output Command ищется в сервисе `0x4f0e`, Port Type и
  Button — в сервисе `0x1523`.
- **Порты** — парсер `parsePortTypeEvent` фильтрует внешние порты 1–2, тип `0x01`
  добавляет порт с мотором, отключение — убирает.
- **Запись** — если моторы ещё не обнаружены, команда уходит на порт 1 (fallback).
  Команда строится в `buildMotorCommand` и кодируется в base64.
- **Безопасность** — сразу после подключения отправляется стоп; при отключении
  отправляется стоп, затем `cancelConnection()`.
- **Очистка** — при потере соединения и выключении Bluetooth локальное состояние
  сбрасывается, `motorPorts` очищается.

## Разрешения (только Android)

`src/shared/ble/permissions.ts`:

- Android 12+ (API 31+): `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`;
- Android 11 и ниже: `ACCESS_FINE_LOCATION` (нужен для сканирования).

Проверка живёт в `hubActions`, а не в клиенте — клиент остаётся чистым транспортом.

## Возможности протокола в BrickPilot

Таблица показывает, что уже есть, а что можно добавить, не меняя справочник
протокола. Актуальность — на момент последней правки документа.

| Возможность | Статус в BrickPilot |
| --- | --- |
| Сканирование и подключение к хабу | реализовано |
| Автоопределение моторов по Port Type | реализовано |
| Управление моторами на портах 1–2 | реализовано |
| Слайдер мощности, ramp, реверс с паузой | реализовано (мощность 20–100, шаг 5) |
| Джойстик: направление и мощность одним движением | реализовано (режим «Джойстик», мёртвая зона ±5 %, мощность 20–100) |
| Heartbeat для удержания мощности | реализовано |
| Повтор потерянной команды | реализовано (до 3 попыток) |
| Стоп при сворачивании приложения и потере хаба | реализовано |
| Button хаба (`0x1526`) | не реализовано |
| Пищалка (канал 5) | не реализовано |
| RGB-светодиод (канал 6) | не реализовано |
| Датчик наклона / движения (tilt, motion) | не реализовано: Port Type распознаёт тип, но режимы и значения не читаются |
| Sensor Value: батарея, ток, напряжение | батарея: уровень читается из стандартной GATT Battery Level (`0x2A19`) при подключении и показывается в статус-баре; ток и напряжение не реализованы |
| Предупреждения low voltage / high current / low signal | не реализовано |
| Переименование хаба | не реализовано |
| Выключение хаба командой | не реализовано |
| Выбор хаба / сохранение последнего устройства | не реализовано (список найденных показывается) |

## Сборка под Android

Требования к окружению: JDK 17 (в проекте проверено на Zulu 17), Android SDK с
buildTools 37.0.0, NDK 28.2.13676358, Node 22.11+.

Основные параметры — `android/build.gradle`:

| Параметр | Значение |
| --- | --- |
| `buildToolsVersion` | 37.0.0 |
| `compileSdkVersion` / `targetSdkVersion` | 37 |
| `minSdkVersion` | 24 |
| `ndkVersion` | 28.2.13676358 |
| `kotlinVersion` | 2.3.21 |

`android/gradle.properties`: `newArchEnabled=true`, `hermesEnabled=true`,
`edgeToEdgeEnabled=true`, `android.builtInKotlin=false`, `android.newDsl=false`
(последние два — опциональный отказ от нового поведения AGP 9).

### Грабли

- **`JAVA_HOME` в неинтерактивном shell.** `.zprofile` не читается при запуске
  команд без интерактивной сессии, поэтому Gradle может взять JVM 11 или
  несуществующий путь. Задавайте явно:
  `JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home ./gradlew ...`.
- **`org.gradle.java.home`.** Если путь в `gradle.properties` протух, Gradle падает
  с «Java home supplied is invalid». Предпочтительнее не фиксировать путь в проекте,
  а задавать `JAVA_HOME`.
- **`adb devices` пусто.** Проверьте кабель (режим передачи файлов, не «только
  зарядка»), «Отладку по USB» и подтверждение ключа на телефоне.
- **Алиас `@/` не резолвится.** Настроен в `tsconfig.json` (`paths`),
  `babel.config.js` (`babel-plugin-module-resolver`), Jest (`moduleNameMapper`).
  После правок конфигов — Metro с `--reset-cache`.
- **Имя приложения.** `name` в `app.json` (`"BrickPilot"`) связан с
  `MainActivity.getMainComponentName()` и `AppRegistry.registerComponent` — менять
  нельзя. Ярлык на Android берётся из `strings.xml` (`app_name = "Brick Pilot"`);
  `displayName` в `app.json` на Android не влияет.
- **Pip-режим Node.** Проект требует Node 22.11+; в проекте использовался Node 24
  через nvm.

## Проверки

Перед коммитом:

```sh
npm run ts-check   # tsc --noEmit
npm run lint       # ESLint (legacy .eslintrc.js)
npm test           # Jest
```

Тесты покрывают `MotorController` (ramp, реверс, троттлинг), `MotorService`
(очередь, повторы, сброс по хабу, `drive`), `getJoystickPower` и сторы.

## Безопасность зависимостей

`npm audit` на момент написания даёт moderate-уязвимости только в dev-зависимостях
(`glob`, `minimatch`, `rimraf` через ESLint, Jest и `babel-plugin-module-resolver`).
`npm audit --omit=dev` — 0 уязвимостей. Автофиксы требуют мажорных обновлений
тулинга, поэтому обновление отложено до планового апгрейда RN/ESLint/Jest.
