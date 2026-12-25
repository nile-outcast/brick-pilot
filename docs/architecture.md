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

Экранов два: управление (`Control`) и настройки мотора (`MotorSettings`). Настройки
мотора открываются шестерёнкой в панели управления и доступны только при найденном
моторе; общий экран настроек хаба пока не сделан. Слои `app → screens → features →
entities → shared` и `settingsStore` готовы к появлению новых экранов (например,
настроек датчиков).

## Стек

| Слой      | Технология                                                      |
| --------- | --------------------------------------------------------------- |
| UI        | React 19, React Native 0.89 (bare CLI)                          |
| Навигация | React Navigation 7 (`native-stack`), `react-native-screens`     |
| Иконки    | `react-native-svg` + `react-native-svg-transformer`             |
| Состояние | Zustand 5                                                       |
| BLE       | react-native-ble-plx 3                                          |
| Типы      | TypeScript 6, `erasableSyntaxOnly`, `typescript-extended-types` |
| Тесты     | Jest                                                            |
| Платформа | только Android (minSdk 24, compile/target 37)                   |

## Структура

```
App.tsx                     вход, провайдеры (SafeArea, StatusBar)
src/
  app/
    navigation/RootNavigator.tsx  стек экранов + жизненный цикл BLE/мотора
  screens/
    ControlScreen/
      ControlScreen.tsx     сборка экрана: статус хаба + поиск или управление мотором
      index.ts              публичный вход
    MotorSettingsScreen/
      MotorSettingsScreen.tsx  AppBar, прокрутка и MotorSettingsPanel
      index.ts              публичный вход
  features/
    hub-connection/
      model/hubActions.ts   сканирование/подключение, связка транспорта и hubStore
      ui/                   HubStatusBar, HubSearchPanel
      index.ts              публичный вход (действия и компоненты)
    motor-control/
      model/
        MotorController.ts  чистая логика (без BLE и таймеров)
        MotorService.ts     контрольный цикл, таймеры, очередь отправки
        motorStore.ts       состояние для UI
        motorActions.ts     синглтон сервиса + действия для UI
        joystickPower.ts    offset джойстика → знаковая мощность
      ui/                   MotorControlPanel, PowerSlider, DriveButtons,
                            ControlModeSwitch, DriveJoystick, MotorSettingsPanel
      index.ts              публичный вход
  entities/
    hub/
      model/types.ts        HubStatus, HubDevice, MotorPort
      model/hubStore.ts     статус, устройства, порты, батарея
      ui/MotorPortsBadge.tsx  индикатор найденных портов
      index.ts              публичный вход
    settings/
      model/types.ts        Settings
      model/defaults.ts     DEFAULT_SETTINGS
      model/settingsStore.ts  настройки и нормализующие сеттеры
      index.ts              публичный вход
  shared/
    ble/                    WedoBleClient, permissions, transport types
    lpf2/                   protocol.ts (UUID, команды), portType.ts (парсер портов)
    config/constants.ts     технические константы (тик, лимиты, таймаут сканирования)
    navigation/             ROUTES, RootStackParamList, useAppNavigation
    theme/                  токены дизайн-системы (palette, colors, spacing, radii,
                            opacity, typography)
    ui/                     Screen, Button, BatteryIndicator, AppBar, IconButton,
                            NumberInput, stateStyles
    ui/icons/               SVG-иконки (Settings.svg, ArrowLeft.svg, Close.svg) и их типизация
```

В каждой папке `shared` свой `index.ts` (у иконок — отдельный `ui/icons/index.ts`):
импорт идёт через `@/shared/theme`, `@/shared/ui`, `@/shared/ui/icons` и т. д.,
глубокие пути (`@/shared/ble/types`) не используются.

Правила слоёв: `app → screens → features → entities → shared`, обратные и cross-imports
запрещены. Между слоями — только алиас `@/`; внутри слайса — относительные пути, в том
числе вверх по каталогу (`../`) в пределах слайса. Импорт из фичи, сущности или папки
`shared` — только через её `index.ts`. Компоненты слайса (`features/*/ui`, `entities/*/ui`) читают сторы
селекторами и вызывают `*Actions` напрямую: данные и действия не пробрасываются через
родителя пропсами. Экран только раскладывает готовые компоненты фич — своих компонентов
в `screens/` нет. Навигацией и жизненным циклом BLE владеет слой `app`. Границы слоёв
проверяет ESLint (`import-x/no-restricted-paths`). Подробнее — в `.kodarules`.

## Поток данных

```
UI (компоненты фич и сущностей)
  │  читают селекторами
  ├── useHubStore      ── status, devices, motorPorts, batteryLevel
  ├── useMotorStore    ── power, direction, controlMode
  └── useSettingsStore ── лимиты и тайминги
  │
  │  вызывают действия
  ├── hubActions.scan/connect/disconnect
  └── motorActions.setPower/startForward/startBackward/stop/drive/setControlMode
        │
        ▼
   MotorService (вне React, синглтон)
     ├── MotorController  — чистая логика: ramp, throttle, reverse pause
     ├── таймеры 50 мс / heartbeat из настроек
     ├── очередь отправки (latest wins) + до 3 попыток
     └── MotorTransport.send(power)
           │
           ▼
   WedoBleClient (транспорт, вне React)
     ├── scan (scanFilter) / connect / discover / subscriptions
     ├── снапшот BleState + события через subscribe()
     └── запись Output Command (writeType, motorPort)
           │
           ▼
        Хаб LPF2 ──► моторы
```

Изменения транспорта попадают в `hubStore` через `hubActions`: она один раз
подписывается на события клиента и раскладывает снапшот `BleState` по сеттерам.
Сам клиент ничего не знает о сторах и доменных типах.

Ключевое правило: **источник истины для UI — Zustand-сторы**. Сервисы вне React
пишут в сторы через сеттеры (`setHubStatus`, `setMotorPower`, ...), компоненты
читают их селекторами. Состояние не дублируется в `useState`.

Экран собирает три части по статусу хаба: `HubStatusBar` (вверху, всегда) показывает
статус подключения и кнопку отключения (`IconButton` с `Close.svg`) при `ready`; при `ready` ниже рендерится
`MotorControlPanel` (строка `MotorPortsBadge`, переключатель «Кнопки | Джойстик» и при
найденных моторах шестерёнка перехода в настройки мотора; ниже — элементы выбранного
режима: `PowerSlider` и `DriveButtons` либо `DriveJoystick`), иначе — `HubSearchPanel`
с кнопкой «Найти хаб», списком найденных хабов и кнопкой «Остановить поиск». Смена
режима останавливает мотор. `ControlScreen` передаёт компонентам только признак `ready`
через ветвление: сами компоненты читают сторы и вызывают действия фич, пропсов у них нет.

Владение компонентами: `HubStatusBar` и `HubSearchPanel` живут в
`features/hub-connection/ui`, панель управления, её части и `MotorSettingsPanel` — в
`features/motor-control/ui`, `MotorPortsBadge` — в `entities/hub/ui` (только отображение
состояния сущности), `BatteryIndicator`, `AppBar`, `Button`, `IconButton`, `NumberInput`,
`Screen` и `stateStyles` — в `shared/ui` (о домене не знают).

## Тема и дизайн-система

Токены — в `src/shared/theme/` (импорт через `@/shared/theme`; `palette` наружу не
реэкспортируется):

- `palette.ts` — единственное место с hex-значениями (слате-палитра и акценты);
- `colors.ts` — семантические цвета (`background`, `surface`, `surfaceMuted`, `border`,
  `text*`, `primary`, `success`, `warning`, `danger`, `dangerFill`);
- `spacing.ts` — отступы (`xs` 4 … `xxxl` 32);
- `radii.ts` — радиусы (`xs` 4, `sm` 8, `md` 10, `lg` 12, `full` 9999);
- `opacity.ts` — `pressed` 0.7, `active` 0.8, `disabled` 0.4;
- `typography.ts` — `fontSizes`, `fontWeights` и готовые стили (`caption`, `bodyStrong`,
  `title`, `buttonLarge` и т. д.).

Токенов размеров (`sizes`) намеренно нет: это константы конкретных компонентов
(размер бегунка, высота поля ввода и т. п.), а не общая шкала.

Состояния интерактивных элементов задаются через `src/shared/ui/stateStyles.ts`
(`pressed` — `opacity.pressed`, `disabled` — `opacity.disabled`). Одно состояние —
один визуальный канал: нажатие лишь уменьшает прозрачность, цвет не меняется; если
компоненту нужен `active`, он не должен менять `opacity`, иначе перебьёт `pressed`.
В `DriveButtons` `active`-стиля нет: направление задаётся на `onPressIn` и
останавливается на `onPressOut`, так что нажатие показывает только `stateStyles.pressed`.

`Button` (`shared/ui`) принимает `variant` (`primary`, `secondary`, `success`, `danger`)
и `size` (`md` — `radii.md` + `bodyStrong`; `lg` — `paddingVertical: spacing.xl`,
`radii.lg`, `buttonLarge`); `DriveButtons` — hold-кнопки на `Button`
(`onPressIn`/`onPressOut`, `size="lg"`). `IconButton` принимает `variant`
(`ghost` — без фона, `surface` — `colors.surface` + рамка `colors.border`, `danger` —
`colors.dangerFill`) и `color` (по умолчанию `colors.text`). Кнопка отключения хаба в
`HubStatusBar` — `IconButton` с `Close.svg`, `variant="danger"`.

## Навигация и жизненный цикл

- `RootNavigator` (`src/app/navigation`) держит `NavigationContainer` и
  `createNativeStackNavigator` с маршрутами `ROUTES.control` и `ROUTES.motorSettings`
  (`headerShown: false`, свой `AppBar`) и владеет жизненным циклом BLE: в эффекте
  вызывает `hubActions.initialize()` и `motorActions.start()`, при размонтировании —
  `motorActions.dispose()`. Поэтому соединение переживает переход между экранами.
- `ControlScreen` по событию навигации `blur` вызывает `motorActions.stop()`: при уходе
  в настройки мотор останавливается, а не продолжает движение.
- `MotorSettingsScreen` — тонкий экран: `Screen` → `AppBar` (кнопка назад с
  `ArrowLeft.svg`, `navigation.goBack()`) → `ScrollView` с `MotorSettingsPanel`.
- Маршруты типизированы в `src/shared/navigation` (`RootStackParamList`),
  доступ к навигации — через `useAppNavigation()`. Экраны параметров не принимают.
- SVG-иконки импортируются как React-компоненты (`react-native-svg-transformer`):
  `metro.config.js` отдаёт `svg` в `sourceExts`, `babel.config.js` добавляет расширение
  для алиаса `@/`, `src/shared/ui/icons/svg.d.ts` типизирует импорт, Jest подменяет
  SVG моком `__mocks__/svgMock.tsx`. Иконки красятся `currentColor`, поэтому цвет
  задаётся пропсом `color` компонента. В коде иконки берутся из `@/shared/ui/icons`
  (`ArrowLeftIcon`, `CloseIcon`, `SettingsIcon`), в `@/shared/ui` они не реэкспортируются.

## Состояние

### `hubStore` (`src/entities/hub/model/hubStore.ts`)

| Поле          | Тип                | Смысл                                                                                    |
| ------------- | ------------------ | ---------------------------------------------------------------------------------------- |
| `status`      | `HubStatus`        | `idle`, `bluetooth_off`, `permission_denied`, `scanning`, `connecting`, `ready`, `error` |
| `devices`     | `Array<HubDevice>` | найденные хабы                                                                           |
| `motorPorts`  | `Array<number>`    | обнаруженные порты с моторами                                                            |
| `batteryLevel`| `Nullable<number>` | уровень заряда из Battery Level (`0x2A19`), `null` пока не прочитан                      |

Сеттеры не создают новый стейт, если значение не изменилось (важно для лишних
ре-рендеров).

### `settingsStore` (`src/entities/settings/model/settingsStore.ts`)

| Поле                | Тип             | По умолчанию     | Смысл                                     |
| ------------------- | --------------- | ---------------- | ----------------------------------------- |
| `motorPort`         | `Nullable<number>` | `null`        | явный порт; `null` — автоопределение; в UI не редактируется |
| `defaultPower`      | `number`        | `80`             | стартовая мощность слайдера               |
| `minPower`          | `number`        | `20`             | нижний предел мощности                    |
| `maxPower`          | `number`        | `100`            | верхний предел мощности                   |
| `powerStep`         | `number`        | `5`              | шаг мощности для слайдера и джойстика     |
| `rampStep`          | `number`        | `25`             | шаг ramp за тик                           |
| `reversePause`      | `number`        | `250`            | пауза перед реверсом, мс                  |
| `heartbeatInterval` | `number`        | `250`            | период повтора мощности, мс               |
| `writeType`         | `BleWriteType`  | `withResponse`   | режим записи Output Command               |
| `scanFilter`        | `BleScanFilter` | `hubName`        | фильтр сканирования по имени хаба         |

Сеттеры нормализуют значения (`0 ≤ minPower ≤ maxPower ≤ MAX_POWER`,
`defaultPower` внутри `minPower`–`maxPower`, `reversePause ≥ 0`) и не создают новый
стейт, если значение не изменилось. Подъём `minPower` поднимает `defaultPower`,
снижение `maxPower` — опускает.

Ноль как `minPower` разрешён: дефолт `MIN_POWER` (20) — это особенность конкретного
мотора, а не протокола, другие наборы работают и ниже. `maxPower` при этом может
опускаться ниже `MIN_POWER`, если `minPower` уже снижен.

### Что редактируется в UI

`MotorSettingsPanel` (`features/motor-control/ui`) даёт пять числовых полей:
`minPower` (0..`maxPower`), `maxPower` (`minPower`..`MAX_POWER`), `defaultPower`
(`minPower`..`maxPower`), `powerStep` (1..`MAX_POWER`) и `rampStep` (1..`MAX_POWER`).
`NumberInput` держит локальный
черновик строки, коммитит в стор только целиком валидные значения, а на `blur`
нормализует (`parseNumberInput`: обрезка, `isNumber`, округление, кламп). Изменения
применяются на лету — `MotorService` подписан на `settingsStore`.

`defaultPower` задаёт стартовую мощность слайдера: `MotorService.start()` применяет её
при запуске, а изменение на лету переносит значение в `motorStore.power`, только пока
мотор не в движении (`!MotorController.isRunning()`); работающий мотор продолжает
текущую команду. Персистентности между запусками приложения нет — настройки живут
в памяти до перезапуска.

Не редактируются в UI: `motorPort` (определяется автоматически по Port Type, найденные
порты показывает `MotorPortsBadge` в шапке), `reversePause`, `heartbeatInterval`,
`writeType` и `scanFilter`. Они остаются в модели с дефолтами.

### `motorStore` (`src/features/motor-control/model/motorStore.ts`)

| Поле          | Тип                | Смысл                                                |
| ------------- | ------------------ | ---------------------------------------------------- |
| `power`       | `number`           | мощность со слайдера, `minPower`–`maxPower`          |
| `direction`   | `MotorDirection`   | `forward`, `backward`, `stopped`                     |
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
- **Heartbeat** (`heartbeatInterval`, по умолчанию 250 мс): повтор текущей мощности,
  пока мотор работает — хаб останавливает мотор, если перестать слать команды.
- **Пауза реверса** (`reversePause`, по умолчанию 250 мс): при смене направления
  сначала отправляется стоп, затем мощность набирается в новом направлении.
- **Ramp** (`rampStep`, по умолчанию 25): мощность меняется ступенями, без резких скачков.
- **Нижний предел** (`minPower`, по умолчанию 20 = `MIN_POWER`, допустим 0): ниже мотор
  не идёт, поэтому слайдер, кнопки и джойстик не отправляют мощность меньше этой; ноль
  остаётся только командой остановки и плавного торможения. Порог 20 — свойство
  конкретного мотора, а не протокола: другие наборы работают и ниже, поэтому минимум
  редактируется вплоть до нуля.
- **Верхний предел** (`maxPower`, по умолчанию 100): слайдер, кнопки, джойстик и
  `setPower` ограничены этим значением.
- **Настройки на ходу**: `MotorService` подписан на `settingsStore` — `rampStep` и
  `reversePause` применяются через `controller.configure`, `heartbeatInterval`
  перезапускает таймер, изменение `minPower`/`maxPower` подтягивает текущую мощность
  в новые рамки, `defaultPower` обновляет `motorStore.power`, пока мотор не в движении.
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
мощность: мёртвая зона ±5 % (`JOYSTICK_DEAD_ZONE`) даёт 0, за её пределами мощность
начинается с `minPower` из настроек (по умолчанию `MIN_POWER` = 20), линейно растёт
до `maxPower` и округляется до `powerStep` из настроек (по умолчанию `POWER_STEP` = 5).

`motorActions.drive(signedPower)` → `MotorService.drive`: знак задаёт направление,
модуль — целевую мощность (при необходимости поднимается до `minPower`);
`motorStore.power` (слайдер) при этом не меняется. Ноль направление не сбрасывает —
мощность плавно снижается до нуля, поэтому быстрый перевод джойстика через центр в
другую сторону проходит штатную паузу реверса 250 мс. `stop()` вызывается только
при отпускании пальца.

### Ограничения запуска

Моторы доступны, только когда `status === 'ready'` и `motorPorts.length > 0`.
`MotorService.startDirection` дополнительно проверяет `transport.isReady()`.

## Транспорт BLE — `WedoBleClient`

Синглтон (`getWedoClient()`), живёт вне React и не знает о сторах и доменных типах.
Отдаёт снапшот `BleState` и события через `subscribe(listener)`; связку с `hubStore`
делает `hubActions`.

- **Сканирование** — по всем устройствам, локальный фильтр по имени
  (`lpf2`, `wedo`, `u0001`) при `scanFilter = 'hubName'`. Имя ненадёжно (см. протокол),
  но advertising-UUID в ble-plx-фильтр не пробрасывается без дублирования нативного кода.
- **Соединение** — таймаут 10 с, затем `discoverAllServicesAndCharacteristics`,
  на Android запрашивается `ConnectionPriority.High`.
- **Характеристики** — Output Command ищется в сервисе `0x4f0e`, Port Type и
  Button — в сервисе `0x1523`.
- **Порты** — парсер `parsePortTypeEvent` фильтрует внешние порты 1–2, тип `0x01`
  добавляет порт с мотором, отключение — убирает; список уходит в `BleState.motorPorts`.
- **Запись** — явный `motorPort` из настроек имеет приоритет, иначе команда уходит на
  все найденные моторы, а если их ещё нет — на порт 1 (fallback). Режим записи —
  `writeType` из настроек; команда строится в `buildMotorCommand` и кодируется в base64.
- **Безопасность** — сразу после подключения отправляется стоп, всегда с
  `withResponse` (`SAFETY_WRITE_TYPE`); при отключении — тоже стоп, затем
  `cancelConnection()`.
- **Очистка** — при потере соединения и выключении Bluetooth локальное состояние
  сбрасывается, `motorPorts` очищается, событие уходит подписчикам.

## Разрешения (только Android)

`src/shared/ble/permissions.ts`:

- Android 12+ (API 31+): `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`;
- Android 11 и ниже: `ACCESS_FINE_LOCATION` (нужен для сканирования).

Проверка живёт в `hubActions`, а не в клиенте — клиент остаётся чистым транспортом.

## Возможности протокола в BrickPilot

Таблица показывает, что уже есть, а что можно добавить, не меняя справочник
протокола. Актуальность — на момент последней правки документа.

| Возможность                                            | Статус в BrickPilot                                                                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Сканирование и подключение к хабу                      | реализовано                                                                                                                                          |
| Автоопределение моторов по Port Type                   | реализовано                                                                                                                                          |
| Управление моторами на портах 1–2                      | реализовано                                                                                                                                          |
| Слайдер мощности, ramp, реверс с паузой                | реализовано (мощность `minPower`–`maxPower`, по умолчанию 20–100, шаг 5; лимиты в настройках)                                                         |
| Джойстик: направление и мощность одним движением       | реализовано (режим «Джойстик», мёртвая зона ±5 %, мощность `minPower`–`maxPower`)                                                                     |
| Heartbeat для удержания мощности                       | реализовано                                                                                                                                          |
| Повтор потерянной команды                              | реализовано (до 3 попыток)                                                                                                                           |
| Стоп при сворачивании приложения и потере хаба         | реализовано                                                                                                                                          |
| Button хаба (`0x1526`)                                 | не реализовано                                                                                                                                       |
| Пищалка (канал 5)                                      | не реализовано                                                                                                                                       |
| RGB-светодиод (канал 6)                                | не реализовано                                                                                                                                       |
| Датчик наклона / движения (tilt, motion)               | не реализовано: Port Type распознаёт тип, но режимы и значения не читаются                                                                           |
| Sensor Value: батарея, ток, напряжение                 | батарея: уровень читается из стандартной GATT Battery Level (`0x2A19`) при подключении и показывается в статус-баре; ток и напряжение не реализованы |
| Предупреждения low voltage / high current / low signal | не реализовано                                                                                                                                       |
| Переименование хаба                                    | не реализовано                                                                                                                                       |
| Выключение хаба командой                               | не реализовано                                                                                                                                       |
| Выбор хаба / сохранение последнего устройства          | не реализовано (список найденных показывается)                                                                                                       |

## Сборка под Android

Требования к окружению: JDK 17 (в проекте проверено на Zulu 17), Android SDK с
buildTools 37.0.0, NDK 28.2.13676358, Node 22.11+.

Основные параметры — `android/build.gradle`:

| Параметр                                 | Значение      |
| ---------------------------------------- | ------------- |
| `buildToolsVersion`                      | 37.0.0        |
| `compileSdkVersion` / `targetSdkVersion` | 37            |
| `minSdkVersion`                          | 24            |
| `ndkVersion`                             | 28.2.13676358 |
| `kotlinVersion`                          | 2.3.21        |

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
- **`react-native-screens` и `MainActivity`.** `MainActivity.onCreate` вызывает
  `super.onCreate(null)`: без этого Android восстанавливает фрагменты экранов со старым
  состоянием, и навигация после перезапуска ломается.
- **`adb devices` пусто.** Проверьте кабель (режим передачи файлов, не «только
  зарядка»), «Отладку по USB» и подтверждение ключа на телефоне.
- **Алиас `@/` не резолвится.** Настроен в `tsconfig.json` (`paths`),
  `babel.config.js` (`babel-plugin-module-resolver`), Jest (`moduleNameMapper`).
  После правок конфигов — Metro с `--reset-cache`.
- **SVG не превращается в компонент.** Нужны все четыре части:
  `react-native-svg-transformer` в `metro.config.js` (`svg` в `sourceExts`, не в
  `assetExts`), `'.svg'` в `babel.config.js`, декларация в
  `src/shared/ui/icons/svg.d.ts` и мок для Jest. После смены трансформера — Metro с
  `--reset-cache`.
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
npm run lint       # ESLint (flat eslint.config.js, включая границы слоёв)
npm test           # Jest
```

Тесты покрывают `MotorController` (ramp, реверс, троттлинг, конфиг), `MotorService`
(очередь, повторы, сброс по хабу, `drive`, настройки), `getJoystickPower`,
`parseNumberInput`, `hubStore`, `settingsStore` и `motorStore`. `__tests__/App.test.tsx`
рендерит приложение целиком, включая `RootNavigator`. SVG в тестах подменяются моком.

## Безопасность зависимостей

`npm audit` на момент написания даёт moderate-уязвимости только в dev-зависимостях
(`glob`, `minimatch`, `rimraf` через ESLint, Jest и `babel-plugin-module-resolver`).
`npm audit --omit=dev` — 0 уязвимостей. Автофиксы требуют мажорных обновлений
тулинга, поэтому обновление отложено до планового апгрейда RN/ESLint/Jest.
