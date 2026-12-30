# VSEM AIM

[Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3864785393) · [English](#english) · [Русский](#русский)

![Bot range](docs/screens/range.jpg)

<a id="english"></a>

## VSEM AIM • 14 solo drills
Choose a drill, then click Weapon to see all 20 guns. Time offers 15, 30, 45, 60 or 90 seconds and 2, 3, 5 or 10 minutes. Choose Default to use the original rules of each drill. Start with the green button. E returns to the menu during a run.

### Train with bots
Choose 1–20 bots in drills 07, 08 and 12–14. Use the sound test to hear a regular kill followed by a headshot. Kill feedback has its own on/off switch.

Long strafe is the default in 07 and 12–14. Click the movement style to cycle through Hold, Short strafe, Rush, Orbit and Long strafe. Try `!aim 7 long 8` for eight bots. Replace long with short, rush, orbit or hold. The bot count is optional.

- 07 • Bot arena. Each hit moves a bot to a new position. Headshots score double. Bots run longer stretches and slow down before turning.
- 08 • Kill house. Clear Dock, Split or Stack. You start with 100 HP and 45 seconds by default.
- 11 • Range. One bot appears at a time across 21 positions in three rows. Choose one of three speeds and Mixed, Hold or Run only. The default series has 30 appearances. A timed series runs until the clock expires. The HUD shows hits, headshots and average response time on hits.
- 12 • Headshots only. Body hits leave the target in play.
- 13 • Waves. Clear all targets to bring in the next wave.
- 14 • Counter-strafe. Only shots fired below 35 units per second count. Watch your speed on the HUD.

### Wall drills
01–05 cover warm-up, flicks, tracking, reactions and small corrections. In 06, check the recoil pattern of 30 shots. Timed runs refresh the pattern every 30 shots. In 09, shoot mint targets and ignore red ones. In 10, practise transfers on a 5 × 3 grid.

### Scores and personal bests
Accuracy is the share of shots that hit a valid target or damage an active bot. A shot counts once. Drills 12 and 14 show how many shots also met the rule. Range tracks targets separately.

In 04 each early shot costs one point. In 09 each red hit costs two. In 06 a smaller RMS radius wins. Keep the group centre on target and land all 30 shots on the wall. With a timer, fire at least 30 and land every shot. In 08 the fastest full clear with HP left wins. In 12 count headshots, in 13 eliminations.

Bests are separate for each weapon, drill setup, wall shape and timer. Old records stay in storage. Compatible scores carry over in 07, 12 and 14.

### How to play
Subscribe, open CS2 under Play → Workshop Maps and start VSEM AIM in a local Custom session alone. All drills are available from the menu. Optional chat shortcuts include `!aim 11` for Range, `!aim 12` for Headshots only and `!menu` to go back. Switch languages with the top button or `!en` and `!ru`. Personal bests persist when CS2 provides local Workshop storage.

### Local installation on Windows

Use Python 3.11+ and a local ZIP containing `compiled/release.json`. Before running any code, compare `Get-FileHash .\map.zip -Algorithm SHA256` with the ZIP digest from an independently trusted release record. Stop on a mismatch. A manifest next to the payload checks consistency only. Use your own build only if you trust the source and build machine.

Extract to a separate directory. Sign in to Steam and close CS2, Hammer and Workshop Tools. Run these commands from the extracted directory for a fresh install.

```powershell
python install.py --status
python install.py --dry-run
python install.py
python install.py --verify
```

Use the same Windows and Steam accounts and the same paths for every command. The default library is under Steam. For another library append, for example, `--game "D:\SteamLibrary\steamapps\common\Counter-Strike Global Offensive"`. The installer uses its `game/csgo` subfolder. The default resource store is `~/VSEM/Trio`. If the path contains spaces, quotes or command separators, choose a simple path such as `--store D:\VSEM\Trio` before installation. Moving either root requires separate planning. Keep the two roots and the extracted files separate. Avoid links, junctions and shared write access.

After installation, open the CS2 console at the main menu and run `exec vsem_trio/aim`. If the interface is missing, check the library and use the full command.

#### Migration and maintenance

Choose the relevant pair of commands below. Each preview makes no changes. The real run checks everything again.

```powershell
python install.py --adopt --legacy-zip OLD.zip --ownership standalone --dry-run
python install.py --adopt --legacy-zip OLD.zip --ownership standalone
python install.py --update --source NEW --dry-run
python install.py --update --source NEW
python install.py --list-backups
python install.py --rollback TXID --dry-run
python install.py --rollback TXID
python install.py --recover --dry-run
python install.py --recover
python install.py --remove --dry-run
python install.py --remove
```

- **Old installation.** `UNMANAGED` means that matching bytes alone cannot establish ownership. Use the original ZIP for **1.0.0 / 1.1.0** in place of `OLD.zip`. Adoption checks its known SHA-256 and every installed VPK and CFG, then backs up and registers the existing version. Use `standalone` only if Trio does not use these files. For confirmed shared use choose `--ownership shared` in both commands. For a verified read-only set, `external` keeps files in place after removal. Stop if provenance is uncertain or any file differs. Older installers ignore the lock. Do not mix them with this protocol.
- **Update.** Run the new installer. Replace `NEW` with the folder containing the new manifest, such as `compiled` or `build/TIMESTAMP`. Exact repeats do nothing. A changed build requires a higher numeric version. Shared resources must stay identical until all owners support coordinated updates.
- **Rollback.** Replace `TXID` with the latest committed ID for these roots. Only its initiating package can undo it. The installer checks the state and backup, then creates another transaction. Later changes or missing files block rollback.
- **Interrupted operation.** Close the game and tools again. Use `--recover` to finish a verified commit or undo uncommitted changes. If a conflict remains, keep the files and history intact and investigate the reported path. Replacement is per file. The whole set may span volumes.
- **Removal.** Only this standalone owner is removed. Shared and external files remain. Status, verification, removal, backup listing, recovery and rollback need only the new runtime and registry. AIM shares the installation paths and lock with MOVEMENT 1.0.4 and MUSEUM 1.0.1. Its separate history lets those versions keep reading their records. Keep `%ProgramData%\VSEM\TrioInstaller-AIM` and `%ProgramData%\VSEM\TrioInstaller` including the state, journals and backups. History is retained without automatic pruning. Use a trusted local PC. Checks do not protect against an active process with the same permissions.

Exit codes are 0 for success, 2 for incorrect arguments, 3 for a conflict, 4 for invalid data, 5 for a busy or unsafe environment, 6 for an I/O failure with no pending target changes and 7 for recovery required.

### Source and tests

The editable map, materials and scripts are in `projects/vsem_aim/source`. Regenerate with `python prepare.py` using Pillow. Run `python qa/source.py` with Node.js available. For compilation, install CS2 Workshop Tools, close CS2 and run `python build.py`. The default build is for Workshop. For a local build, choose an explicit version (1.2.0 is an example), then substitute the generated directory for `build/TIMESTAMP`.

```powershell
python prepare.py
python qa/source.py
python build.py --local --version 1.2.0
python package.py --source build/TIMESTAMP --out map.zip
python package.py --check map.zip
python install.py --source build/TIMESTAMP --dry-run
python install.py --source build/TIMESTAMP
```

Run offline installer tests from the checkout with `python -IB -m unittest discover -s qa -p test_installer.py -v`. They use temporary data. For all three maps, place this checkout beside `vsem-movement` and `vsem-museum`.

### In game

![Drill selection](docs/screens/aim.jpg)

<a id="русский"></a>

## VSEM AIM • 14 упражнений для одного игрока
Выберите упражнение и нажмите «Оружие». Все 20 видов оружия видны сразу. В меню «Время» можно выбрать 15, 30, 45, 60 или 90 секунд, а также 2, 3, 5 или 10 минут. Кнопка «По режиму» возвращает стандартные правила упражнения. Зелёная кнопка запускает тренировку. Во время упражнения E открывает меню.

### Тренировки с ботами
В упражнениях 07, 08 и 12–14 можно выбрать от 1 до 20 ботов. Кнопка проверки звука проигрывает сначала обычное убийство, затем хедшот. Звуки убийств можно отключить.

В упражнениях 07 и 12–14 по умолчанию включён длинный стрейф. Нажимайте на стиль движения, чтобы выбрать стойку, короткий стрейф, рывок, бег по кругу или длинный стрейф. Для восьми ботов введите `!aim 7 long 8`. Вместо long можно указать short, rush, orbit или hold. Число ботов можно опустить.

- 07 • Арена ботов. После попадания бот меняет позицию. За попадание в голову дают два очка. Боты пробегают длинные отрезки и замедляются перед сменой направления.
- 08 • Зачистка. Пройдите Dock, Split или Stack. В начале у вас 100 HP, по умолчанию на зачистку даётся 45 секунд.
- 11 • Полигон. Боты появляются по одному на 21 позиции в трёх рядах. Выберите один из трёх темпов и поведение ботов — смешанное, на месте или только бег. По умолчанию в серии 30 появлений. С таймером серия длится до конца отсчёта. На экране видны попадания, хедшоты и среднее время реакции при попадании.
- 12 • Только в голову. После попадания в корпус бот остаётся в игре.
- 13 • Волны. Уберите все цели, чтобы появилась следующая волна.
- 14 • Контрстрейф. Засчитываются выстрелы при скорости ниже 35 ед/с. Текущая скорость видна на экране.

### Тренировки в тире
01–05 — разминка, флики, сопровождение, реакция и короткие доводки. В упражнении 06 оцените разброс 30 пуль. С таймером рисунок отдачи обновляется каждые 30 выстрелов. В 09 стреляйте по мятным целям и пропускайте красные. В 10 тренируйте переводы на сетке 5 × 3.

### Счёт и рекорды
Точность — доля выстрелов, попавших в разрешённую мишень или нанёсших урон активному боту. Один выстрел учитывается один раз. В 12 и 14 отдельно видна доля зачётных выстрелов. На полигоне есть отдельный счётчик целей.

В 04 ранний выстрел стоит одного очка, в 09 попадание в красную цель — двух. В 06 побеждает меньший радиус RMS. Центр группы должен быть в мишени, все 30 пуль — в стенде. С таймером нужно от 30 выстрелов, все в стенд. В 08 важна скорость полной зачистки с остатком HP. В 12 считаются хедшоты, в 13 — устранения.

У каждого оружия, набора настроек, формы мишени и таймера свои рекорды. Старые записи сохраняются. В 07, 12 и 14 учитываются совместимые результаты.

### Как играть
Подпишитесь и откройте VSEM AIM через «Играть» → «Карты из Мастерской» в CS2. Запустите локальный режим Custom в одиночку. Все упражнения доступны из меню. По желанию используйте чат. Команда `!aim 11` откроет полигон, `!aim 12` запустит «Только в голову», а `!menu` вернёт в меню. Язык меняется верхней кнопкой или командами `!ru` и `!en`. Рекорды сохраняются, если CS2 предоставляет локальное хранилище Мастерской.

### Локальная установка в Windows

Нужны Python 3.11+ и локальный ZIP с `compiled/release.json`. До запуска кода сравните результат `Get-FileHash .\map.zip -Algorithm SHA256` с хешем ZIP из независимого доверенного источника. При расхождении остановитесь. Манифест рядом с файлами проверяет их целостность, но не подтверждает издателя. Используйте собственную сборку, только если доверяете исходникам и компьютеру сборки.

Распакуйте архив отдельно. Войдите в Steam, закройте CS2, Hammer и Workshop Tools. Для первой установки выполните в распакованной папке следующие команды.

```powershell
python install.py --status
python install.py --dry-run
python install.py
python install.py --verify
```

При каждом запуске используйте те же учётные записи Windows и Steam и те же пути. По умолчанию используется библиотека Steam. Для другой библиотеки добавьте к каждой команде, например, `--game "D:\SteamLibrary\steamapps\common\Counter-Strike Global Offensive"`. Установщик работает с подпапкой `game/csgo`. Ресурсы по умолчанию хранятся в `~/VSEM/Trio`. Если путь содержит пробелы, кавычки или разделители команд, заранее выберите простой путь, например `--store D:\VSEM\Trio`. Перенос любого корня требует отдельной процедуры. Разделяйте оба корня и каталог распаковки. Избегайте ссылок, соединений каталогов и общего доступа на запись.

После установки откройте консоль из главного меню CS2 и выполните `exec vsem_trio/aim`. Если интерфейс отсутствует, проверьте библиотеку и используйте полную команду.

#### Миграция и обслуживание

Выберите нужную пару команд. Предварительный просмотр ничего не записывает. При выполнении установщик повторяет проверки.

```powershell
python install.py --adopt --legacy-zip OLD.zip --ownership standalone --dry-run
python install.py --adopt --legacy-zip OLD.zip --ownership standalone
python install.py --update --source NEW --dry-run
python install.py --update --source NEW
python install.py --list-backups
python install.py --rollback TXID --dry-run
python install.py --rollback TXID
python install.py --recover --dry-run
python install.py --recover
python install.py --remove --dry-run
python install.py --remove
```

- **Старая установка.** При `UNMANAGED` совпадения байтов недостаточно для подтверждения владельца. Подставьте вместо `OLD.zip` исходный ZIP версии **1.0.0 / 1.1.0**. Установщик проверит известный SHA-256 архива и все установленные VPK и CFG, сделает резервную копию и зарегистрирует текущую версию. Выбирайте `standalone`, только если Trio не использует эти файлы. При подтверждённом совместном использовании укажите `--ownership shared` в обеих командах. Для проверенного набора только для чтения вариант `external` сохраняет файлы после удаления. При сомнениях в происхождении и расхождениях остановитесь. Старые установщики игнорируют блокировку. Не смешивайте их с этим протоколом.
- **Обновление.** Запускайте новый установщик. Вместо `NEW` укажите каталог нового манифеста, например `compiled` или `build/TIMESTAMP`. Точный повтор ничего не меняет. Для изменённой сборки нужен больший номер версии. Общие ресурсы должны оставаться идентичными до появления согласованного обновления всех владельцев.
- **Откат.** Подставьте вместо `TXID` идентификатор последней зафиксированной операции для этих корней. Отменить её может только пакет, который её выполнил. После проверки состояния и копии установщик создаст новую транзакцию. Последующие правки и потеря файлов блокируют откат.
- **Сбой.** Снова закройте игру и инструменты. Команда `--recover` завершит подтверждённую операцию или отменит незафиксированные изменения. Если конфликт остался, сохраните файлы и историю, проверьте указанный путь. Замена происходит по одному файлу. Набор может находиться на нескольких томах.
- **Удаление.** Снимается только владение этой отдельной карты. Общие и внешние файлы остаются. Для просмотра состояния и копий, проверки, удаления, восстановления и отката достаточно нового установщика с модулями и реестра. AIM использует общие пути установки и блокировку с MOVEMENT 1.0.4 и MUSEUM 1.0.1. Для совместимости с этими версиями история AIM хранится отдельно. Сохраните `%ProgramData%\VSEM\TrioInstaller-AIM` и `%ProgramData%\VSEM\TrioInstaller` с состоянием, журналами и копиями. Автоматической очистки истории нет. Используйте доверенный компьютер. Проверки не защищают от активного процесса с теми же правами.

Коды завершения — 0 при успехе, 2 при ошибке параметров, 3 при конфликте, 4 при неверных данных, 5 при блокировке или небезопасной среде, 6 при ошибке ввода-вывода без незавершённых изменений целевых файлов и 7 при необходимости восстановления.

### Исходники и проверка

Карта, материалы и скрипты находятся в `projects/vsem_aim/source`. Для обновления исходников установите Pillow и выполните `python prepare.py`. Для проверки выполните `python qa/source.py` с установленным Node.js. Для компиляции установите CS2 Workshop Tools, закройте CS2 и запустите `python build.py`. Обычная сборка предназначена для Мастерской. Для локальной сборки укажите версию явно (1.2.0 приведена для примера), затем замените `build/TIMESTAMP` именем созданного каталога.

```powershell
python prepare.py
python qa/source.py
python build.py --local --version 1.2.0
python package.py --source build/TIMESTAMP --out map.zip
python package.py --check map.zip
python install.py --source build/TIMESTAMP --dry-run
python install.py --source build/TIMESTAMP
```

Автономные тесты установщика запускаются из дерева исходников командой `python -IB -m unittest discover -s qa -p test_installer.py -v`. Они используют временные данные. Для проверки совместимости положите рядом с этим проектом папки `vsem-movement` и `vsem-museum`.

---

Counter-Strike 2 and the game assets referenced by this map belong to Valve. The game supplies these resources at runtime.
