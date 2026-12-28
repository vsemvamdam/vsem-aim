# VSEM AIM

[Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3864785393) · [English](#english) · [Русский](#русский)

![Bot range](docs/screens/range.jpg)

<a id="english"></a>

## VSEM AIM • 11 solo drills
Start with `!aim 11` in chat. A bot appears at one of 21 positions across three rows. In Mixed mode, some bots stand still and others run sideways. Each series has 30 appearances. The HUD tracks hits, headshots and average response time on hits.

### Pick a drill

[*]01–05 • Warm up, flick between targets, track a moving mark, test your reaction and practise small corrections.
[*]06 • Fire 30 shots and check how tightly they group around the centre.
[*]07 • Take on bots in the arena. Headshots score double.
[*]08 • Clear Dock, Split or Stack within 45 seconds. Choose two to five bots.
[*]09–10 • Shoot mint targets while ignoring red ones, or practise transfers across a 15-position grid.
[*]11 • Pick one of three speeds and choose Mixed, Hold or Run only.
### How to play
Subscribe and open VSEM AIM in CS2 under Play → Workshop Maps. Start a local Custom session alone. Select a drill, pick one of 20 weapons and press Start. Type `!aim 6` for recoil practice or replace 6 with another drill number. Press E or type `!menu` to return. Use `!en` or `!ru` for language.

Wall drills measure bullet impacts. Bot drills have their own scoring. Records persist when CS2 provides local Workshop storage. Designed for one player on a local server.

### Local installation on Windows

Download the release ZIP with the compiled map and extract it. Keep Steam open with CS2 closed.

1. Install Python 3.11 or later and run `python install.py` in the extracted directory. For a different Steam library use `--game "D:\SteamLibrary\steamapps\common\Counter-Strike Global Offensive"`.
2. Open the CS2 developer console from the main menu and run `exec vsem_trio/aim`. If the interface is missing, check the selected library and use the full command.
3. To remove the installed copy, close CS2 and run `python install.py --remove` with the same options. This edition shares local files with the VSEM Trio bundle.

### Source and tests

The editable map, materials and scripts are in `projects/vsem_aim/source`. Regenerate with `python prepare.py` using Pillow. Run `python qa/source.py` with Node.js available. For compilation, install CS2 Workshop Tools, close CS2 and run `python build.py`. Install the result with `python install.py --source build/TIMESTAMP`, replacing TIMESTAMP with the generated folder name.

### In game

![Drill selection](docs/screens/aim.jpg)

<a id="русский"></a>

## VSEM AIM • 11 упражнений для одного игрока
Напишите в чат `!aim 11`. Бот появится на одной из 21 позиции в трёх рядах. В смешанном режиме одни боты стоят на месте, другие бегут вбок. В серии 30 появлений. На экране видны попадания, выстрелы в голову и среднее время реакции при попадании.

### Выберите упражнение

[*]01–05 • Разомнитесь, потренируйте флики, сопровождение цели, реакцию и короткие доводки прицела.
[*]06 • Сделайте 30 выстрелов и проверьте кучность вокруг центральной отметки.
[*]07 • Выйдите на арену с ботами. Попадания в голову дают вдвое больше очков.
[*]08 • Зачистите Dock, Split или Stack за 45 секунд. Выберите от двух до пяти ботов.
[*]09–10 • Стреляйте по мятным мишеням и пропускайте красные или переводите прицел по сетке из 15 позиций.
[*]11 • Выберите один из трёх темпов и поведение ботов. Доступны смешанный режим, стрельба по стоящим и только бег.
### Как играть
Подпишитесь и откройте VSEM AIM в CS2 через «Играть» → «Карты из Мастерской». Запустите локальный режим Custom в одиночку. Выберите упражнение, один из 20 видов оружия и нажмите «Начать». Команда `!aim 6` запускает тренировку отдачи. Подставьте другой номер для смены упражнения. Нажмите E или напишите `!menu` для возврата. Язык меняется через `!ru` и `!en`.

В тире учитываются точки попадания пуль в стену. У упражнений с ботами свои правила подсчёта. Рекорды сохраняются, если CS2 предоставляет локальное хранилище Мастерской. Карта рассчитана на одного игрока на локальном сервере.

### Локальная установка в Windows

Скачайте ZIP из раздела Releases с готовой картой и распакуйте его. Оставьте Steam открытым и закройте CS2.

1. Установите Python 3.11 или новее и выполните `python install.py` в распакованном каталоге. Для другой библиотеки Steam укажите, например, `--game "D:\SteamLibrary\steamapps\common\Counter-Strike Global Offensive"`.
2. Откройте CS2. Из главного меню введите в консоль `exec vsem_trio/aim`. Если интерфейс отсутствует, проверьте путь к игре и используйте полную команду.
3. Для удаления закройте CS2 и запустите `python install.py --remove` с теми же параметрами. Локальная карта и комплект VSEM Trio используют общие файлы.

### Исходники и проверка

Карта, материалы и скрипты находятся в `projects/vsem_aim/source`. Для обновления исходников установите Pillow и выполните `python prepare.py`. Для проверки выполните `python qa/source.py` с установленным Node.js. Для компиляции установите CS2 Workshop Tools, закройте CS2 и запустите `python build.py`. Установите результат командой `python install.py --source build/TIMESTAMP`, подставив вместо TIMESTAMP имя созданного каталога.

---

Counter-Strike 2 and the game assets referenced by this map belong to Valve. The game supplies these resources at runtime.
