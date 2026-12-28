# VSEM AIM

[Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3864785393) · [English](#english) · [Русский](#русский)

![Bot range](docs/screens/range.jpg)

<a id="english"></a>

## VSEM AIM • 14 solo drills
Choose a drill, then click Weapon to see all 20 guns. Time offers 15, 30, 45, 60 or 90 seconds and 2, 3, 5 or 10 minutes. Choose Default to use the original rules of each drill. Start with the green button. E returns to the menu during a run.

### Train with bots
Choose 1–20 bots in drills 07, 08 and 12–14. Use the sound test to hear a regular kill followed by a headshot. Kill feedback has its own on/off switch.

[*]07 • Bot arena. Each hit moves a bot to a new position. Headshots score double. Choose Hold, Strafe, Rush or Orbit.
[*]08 • Kill house. Clear Dock, Split or Stack. You start with 100 HP and 45 seconds by default.
[*]11 • Range. One bot appears at a time across 21 positions in three rows. Choose one of three speeds and Mixed, Hold or Run only. The default series has 30 appearances. A timed series runs until the clock expires. The HUD shows hits, headshots and average response time on hits.
[*]12 • Headshots only. Body hits leave the target in play.
[*]13 • Waves. Clear all targets to bring in the next wave.
[*]14 • Counter-strafe. Only shots fired below 35 units per second count. Watch your speed on the HUD.
### Wall drills
01–05 cover warm-up, flicks, tracking, reactions and small corrections. In 06, check the recoil pattern of 30 shots. Timed runs refresh the pattern every 30 shots. In 09, shoot mint targets and ignore red ones. In 10, practise transfers on a 5 × 3 grid.

### How to play
Subscribe, open CS2 under Play → Workshop Maps and start VSEM AIM in a local Custom session alone. All drills are available from the menu. Optional chat shortcuts include `!aim 11` for Range, `!aim 12` for Headshots only and `!menu` to go back. Switch languages with the top button or `!en` and `!ru`. Personal bests persist when CS2 provides local Workshop storage.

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

## VSEM AIM • 14 упражнений для одного игрока
Выберите упражнение и нажмите «Оружие». Все 20 видов оружия видны сразу. В меню «Время» можно выбрать 15, 30, 45, 60 или 90 секунд, а также 2, 3, 5 или 10 минут. Кнопка «По режиму» возвращает стандартные правила упражнения. Зелёная кнопка запускает тренировку. Во время упражнения E открывает меню.

### Тренировки с ботами
В упражнениях 07, 08 и 12–14 можно выбрать от 1 до 20 ботов. Кнопка проверки звука проигрывает сначала обычное убийство, затем хедшот. Звуки убийств можно отключить.

[*]07 • Арена ботов. После попадания бот меняет позицию. За попадание в голову дают два очка. Боты могут стоять, стрейфить, делать рывки или бежать по кругу.
[*]08 • Зачистка. Пройдите Dock, Split или Stack. В начале у вас 100 HP, по умолчанию на зачистку даётся 45 секунд.
[*]11 • Полигон. Боты появляются по одному на 21 позиции в трёх рядах. Выберите один из трёх темпов и поведение ботов — смешанное, на месте или только бег. По умолчанию в серии 30 появлений. С таймером серия длится до конца отсчёта. На экране видны попадания, хедшоты и среднее время реакции при попадании.
[*]12 • Только в голову. После попадания в корпус бот остаётся в игре.
[*]13 • Волны. Уберите все цели, чтобы появилась следующая волна.
[*]14 • Контрстрейф. Засчитываются выстрелы при скорости ниже 35 ед/с. Текущая скорость видна на экране.
### Тренировки в тире
01–05 — разминка, флики, сопровождение, реакция и короткие доводки. В упражнении 06 оцените разброс 30 пуль. С таймером рисунок отдачи обновляется каждые 30 выстрелов. В 09 стреляйте по мятным целям и пропускайте красные. В 10 тренируйте переводы на сетке 5 × 3.

### Как играть
Подпишитесь и откройте VSEM AIM через «Играть» → «Карты из Мастерской» в CS2. Запустите локальный режим Custom в одиночку. Все упражнения доступны из меню. По желанию используйте чат. Команда `!aim 11` откроет полигон, `!aim 12` запустит «Только в голову», а `!menu` вернёт в меню. Язык меняется верхней кнопкой или командами `!ru` и `!en`. Рекорды сохраняются, если CS2 предоставляет локальное хранилище Мастерской.

### Локальная установка в Windows

Скачайте ZIP из раздела Releases с готовой картой и распакуйте его. Оставьте Steam открытым и закройте CS2.

1. Установите Python 3.11 или новее и выполните `python install.py` в распакованном каталоге. Для другой библиотеки Steam укажите, например, `--game "D:\SteamLibrary\steamapps\common\Counter-Strike Global Offensive"`.
2. Откройте CS2. Из главного меню введите в консоль `exec vsem_trio/aim`. Если интерфейс отсутствует, проверьте путь к игре и используйте полную команду.
3. Для удаления закройте CS2 и запустите `python install.py --remove` с теми же параметрами. Локальная карта и комплект VSEM Trio используют общие файлы.

### Исходники и проверка

Карта, материалы и скрипты находятся в `projects/vsem_aim/source`. Для обновления исходников установите Pillow и выполните `python prepare.py`. Для проверки выполните `python qa/source.py` с установленным Node.js. Для компиляции установите CS2 Workshop Tools, закройте CS2 и запустите `python build.py`. Установите результат командой `python install.py --source build/TIMESTAMP`, подставив вместо TIMESTAMP имя созданного каталога.

---

Counter-Strike 2 and the game assets referenced by this map belong to Valve. The game supplies these resources at runtime.
