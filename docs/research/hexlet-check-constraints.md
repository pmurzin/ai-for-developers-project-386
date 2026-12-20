# Ограничения проверки Хекслета на контракт API

Исследование по тикету «Ограничения проверки Хекслета на контракт API» (карта решений проекта).
Дата: 2026-12-20. Статус: закрыто, публичных ограничений на контракт не найдено.

## Короткий ответ

Автоматическая проверка (`hexlet-check`) не запускает наши тесты, не обращается к опубликованному адресу и ничего не знает про API: она собирает образ по `Dockerfile` из корня репозитория, поднимает контейнер с `PORT=8080` и проверяет, что `GET /` вернул `200`. Всё содержательное — контракт, слоты, пересечения, тесты, трекер — смотрит наставник по чек-листу, и он сверяет живой API **с нашим собственным контрактом**, а не с фиксированным эталоном.

Поэтому пути `/api/v1/meeting-types`, `/api/v1/bookings`, схемы, коды ошибок и формат `{code, message}` из README проверкой не навязываются и не проверяются. Рабочие часы, часовой пояс, шаг слотов и начало окна задание прямо отдаёт на выбор студенту («например с 09:00 до 18:00», «Пути, методы и поля вы выбираете сами»), так что `09:00–17:00` — наше решение, а не требование, и `09:00–18:00` прошло бы точно так же.

## 1. Что запускает workflow

`.github/workflows/hexlet-check.yml` — сгенерированный файл, он совпадает с шаблоном из репозитория action-а: `actions/checkout@v7`, затем `uses: hexlet/project-action@release` с `hexlet-id: ${{ secrets.HEXLET_ID }}` ([examples/hexlet-check.yml](https://raw.githubusercontent.com/Hexlet/project-action/main/examples/hexlet-check.yml)).

Сам action — JavaScript-action на `node24` с точками входа `dist/run-tests/index.js` и `dist/run-post-actions/index.js` ([action.yml](https://raw.githubusercontent.com/Hexlet/project-action/main/action.yml)).

Что он делает по коду `src/index.js` ([источник](https://raw.githubusercontent.com/Hexlet/project-action/main/src/index.js)):

1. Запрашивает у Хекслета данные участника проекта — `GET /api/user_project_github_workflow/project_members/{id}.json` — и отправляет вердикт в `POST .../{id}/checks.json` ([src/routes.js](https://raw.githubusercontent.com/Hexlet/project-action/main/src/routes.js)).
2. Если у проекта не включены тесты (`tests_on`), завершается успешно с предупреждением `Tests will run during review step`. Это же описано в справке Хекслета: «До отправки на проверку экшен запускается на каждом коммите, но тесты не прогоняет» ([help.hexlet.io](https://help.hexlet.io/project-work/avtoproverka-proektov)).
3. Иначе тянет публичный образ проверки `hexletprojects/${projectMember.project.image_name}:latest`, копирует из него каркас проверки и кладёт туда код студента: `docker run ... bash -c "cp -r /project/. /mnt/source && rm -rf /mnt/source/code"`, затем `io.cp(code, codePath)` — то есть весь репозиторий попадает в каталог `code/`.
4. Собирает образ и запускает проверку через Docker Compose: `docker compose -f docker-compose.yml run --rm app make setup`, затем `docker compose -f docker-compose.yml run --rm test`. Вердикт — код возврата сервиса `test` (в комментарии к коду: «The verdict is the exit code of the test service»).
5. При падении печатает `docker compose logs --no-color --tail 200`; аннотация на прогоне при этом общая: «The tests have failed. Examine what they have to say. Inhale deeply. Exhale. Fix the code.»

Имя образа для нашего проекта через API не подтверждается (см. раздел 8), но содержимое образа `hexletprojects/ai_assisted_development_calendar_slot_project_ru` совпадает с нашим заданием: `__data__/spec.yml` называет проект «Календарь звонков», `summary` — «Разработайте совместно с ИИ сервис для бронирования календаря», шаги ссылаются на скиллы `/wayfinder`, `/to-spec`, `/to-tickets`, `/implement-spec` (те же, что в `docs/agents/` этого репозитория). Образ публичный: `is_private: false`, `pull_count: 9558`, `last_updated: 2026-11-24` ([Docker Hub API](https://hub.docker.com/v2/repositories/hexletprojects/ai_assisted_development_calendar_slot_project_ru/)).

## 2. Что реально лежит в образе проверки

Содержимое проверено напрямую: последний слой манифеста `latest` (`sha256:665c3a978e2b1860da359374e9ad81acee4001be9735bf85293a171d31ac8b40`, 5 515 021 байт) — это слой `COPY . .` с каркасом проверки ([манифест](https://registry-1.docker.io/v2/hexletprojects/ai_assisted_development_calendar_slot_project_ru/manifests/latest)).

Единственный тест — `__tests__/00-smoke.spec.ts`:

```ts
test("smoke: application opens", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
});
```

`playwright.config.ts`: `testDir: "__tests__"`, `baseURL = process.env.BASE_URL ?? "http://localhost:8080"`, `timeout: 10_000`, `locale: "ru-RU"`, один проект `chromium`.

`docker-compose.yml` каркаса:

- сервис `app` — `command: make code-run-compose`, healthcheck `curl -fsS http://localhost:8080/` c `interval: 2s` и `retries: 300`, сетевой алиас `calendar.test`;
- сервис `test` — `command: make test`, `BASE_URL: http://calendar.test:8080`, `depends_on: app: condition: service_healthy`.

`Makefile` каркаса: `test: npm test` (`npm test` = `playwright test`), `setup: @make code-setup`, `code-setup: docker build -t $(APP_IMAGE) -f code/Dockerfile code`, `code-run-compose: docker run --rm --name calendar-slot-code --network container:$$HOSTNAME -e PORT=8080 $(APP_IMAGE)`.

Отсюда — фактические требования инфраструктуры, которые проверяются машинно:

| Требование | Откуда следует |
|---|---|
| `Dockerfile` лежит в корне репозитория | `code-setup` собирает `code/Dockerfile`, где `code/` — копия репозитория студента |
| Образ собирается без ручных шагов | `docker build ... code` |
| Приложение стартует само по `docker run` без команды | `code-run-compose` не передаёт команду, только `-e PORT=8080` |
| Приложение слушает порт из `PORT` | `-e PORT=8080`, healthcheck на `localhost:8080` |
| `GET /` отвечает `200` | единственный тест |
| Приложение поднимается без внешних зависимостей | в compose нет БД; healthcheck ждёт до 300 × 2 c ≈ 10 минут |
| Контейнер запускается с доступом к docker.sock хоста | `volumes: /var/run/docker.sock` в сервисе `app` |

Если `Dockerfile` нет, проверка падает на сборке с сообщением `open Dockerfile: no such file or directory` (`__data__/checklist.md` в образе).

## 3. Чего автопроверка не проверяет

Прямые формулировки из образа проверки:

- `__data__/checklist.md`: «Автоматическая проверка собирает образ по _Dockerfile_ из корня репозитория, запускает контейнер с переменной `PORT=8080` и ждёт, что главная страница ответит кодом 200»; «Про контракт, бронирования, тесты и трекер автопроверка не знает ничего. Всё это смотрит наставник по четырём зонам ниже»; «Для проверки в репозитории должны быть два файла, остальная структура остаётся на вашем усмотрении» (`.github/workflows/hexlet-check.yml` и `Dockerfile`).
- `__data__/review-checklist.md` (файл для наставника): «Автопроверка собирает `code/Dockerfile`, поднимает контейнер с `PORT=8080` и проверяет, что `GET /` вернул `200`. Про контракт, бронирования, занятость слотов, тесты и трекер она не знает ничего».
- `README.md` каркаса проверки: «Проверка Хекслета собирает `code/Dockerfile`, запускает контейнер с `PORT=8080` и проверяет `GET /` с ответом `200`. Этот уровень не знает маршрутов API и структуры приложения студента».

Ни одного упоминания `/api/v1/...`, конкретных схем, кодов `400/404/409` или формата ошибок в каркасе нет — проверять их нечем: тест один и он про главную страницу.

## 4. Что проверяет наставник и с чем он сверяет API

Четыре зоны из `__data__/checklist.md`: «Функциональность», «Проверяемость», «Настройка агентной разработки», «Следы работы по скиллам».

Ключевой пункт про контракт (`__data__/review-checklist.md`): «Ответы живого API совпадают с контрактом: пути, методы, имена полей, коды». То есть сверяется соответствие **нашему** TypeSpec/OpenAPI, а не внешнему эталону. Там же: «Эталон лежит в `code/` и служит ориентиром по смыслу: стек и структура каталогов у студента свои».

Про пункты вне задания: «Ответы на ошибки фреймворка (невалидный JSON, неизвестный маршрут, неверный Content-Type) и ограничения значений сверх контракта (длина строк, кратность длительности) в требованиях шагов не заданы. Возвращать проект по ним не нужно, замечание можно оставить рекомендацией» и «Рекомендации по улучшению, внешние сканы зависимостей и требования сверх задания не блокируют приёмку».

Про время: «Окно записи 14 календарных дней в рабочие часы владельца, начало окна, часы и часовой пояс записаны в спецификации, слот длится столько, сколько выбранный тип встречи, занятые слоты не показываются свободными».

## 5. Обязательна ли сетка 09:00–17:00

Нет. Задание отдаёт эти параметры студенту прямым текстом (шаги из образа проверки):

- `__data__/steps/40-spec.md`: «Слоты формируются в рабочие часы владельца, например с 09:00 до 18:00. Часы работы и часовой пояс, в котором они заданы, тоже записываются в спецификацию».
- `__data__/steps/40-spec.md`, «Требования»: «Пути, методы и поля вы выбираете сами»; «Внутреннюю реализацию, стек и структуру проекта вы выбираете сами».
- `__data__/steps/05-intro.md`: «Начало с сегодняшнего или завтрашнего дня, часы работы владельца и часовой пояс вы выбираете и записываете в спецификации. Длительность слота совпадает с длительностью типа встречи, шаг доступных стартов тоже фиксируется в спецификации»; «Проект можно выполнить на любом стеке технологий».
- `__data__/steps/40-spec.md` про шаг сетки: «Шаг доступных стартов запишите в спецификации. Он может совпадать с длительностью типа или быть общим для всех типов».

Эталонное решение в образе использует другие часы, чем наш README: `code/docs/adr/0002-booking-window.md` — «Рабочие часы владельца заданы с 09:00 до 18:00 UTC. Окно охватывает 14 календарных дней с завтрашнего дня».

Публичные работы, у которых `hexlet-check` зелёный, тоже расходятся с нашим README по сетке и контракту:

| Репозиторий | Прогон | Что в README |
|---|---|---|
| [frostiks777](https://github.com/frostiks777/ai-for-developers-project-386) | [success, 2026-10-06](https://github.com/frostiks777/ai-for-developers-project-386/actions/runs/37510660813) | «будни 10:00–18:00, слот 30 мин», контракт вида `/api/v1/hosts/{slug}/...` |
| [Vladimir226](https://github.com/Vladimir226/ai-for-developers-project-386) | [success, 2026-11-08](https://github.com/Vladimir226/ai-for-developers-project-386/actions/runs/42471176385) | «дефолт Пн–Пт 09:00–18:00», `/api/v1/event-types`, `/api/v1/working-hours` |

Статусы прогонов получены через GitHub API (`/actions/workflows/hexlet-check.yml/runs`), часы — из `README.md` этих репозиториев.

## 6. Что всё-таки жёстко

| Требование | Источник |
|---|---|
| Окно 14 календарных дней, сдвигается с датой | `steps/05-intro.md`, `steps/40-spec.md` |
| Пересечения запрещены, включая частичное наложение разных типов | `steps/40-spec.md` |
| Смежные встречи разрешены: следующая может начинаться в момент окончания предыдущей | `steps/05-intro.md` |
| Правила действуют и при двух одновременных запросах | `steps/05-intro.md` |
| Правила бронирования выполняются на сервере | `checklist.md`, `review-checklist.md` |
| Контракт: TypeSpec → OpenAPI → клиентский SDK; серверная генерация — если есть генератор для фреймворка | `checklist.md`, `steps/40-spec.md` |
| `Dockerfile` в корне, старт по `PORT`, `GET /` → `200` | `steps/60-deploy.md`, каркас проверки |
| Публичная ссылка на задеплоенное приложение в `README.md` | `steps/60-deploy.md` |
| Тесты и линтер в GitHub Actions, зелёный прогон на основной ветке | `checklist.md` |
| `AGENTS.md`, `docs/agents/`, `GLOSSARY.md`, `docs/adr/`, карта решений и тикеты в Issues, Conventional Commits, release-please | `checklist.md` |
| В истории нет секретов | `checklist.md`, `steps/60-deploy.md` |

Свободный выбор: пути, методы и имена полей API; рабочие часы; часовой пояс; начало окна (сегодня или завтра); шаг стартов; стек; хранение (память или БД); структура каталогов.

## 7. Что это значит для нашего репозитория

- README-дизайн (`/api/v1/meeting-types`, `/api/v1/bookings`, `09:00–17:00 UTC`, Пн–Пт, шаг 30 минут, коды `SLOT_TAKEN`/`SLOT_OUT_OF_WINDOW`) не противоречит проверке: это наши собственные решения, и наставник сверит живой API именно с нашим TypeSpec/OpenAPI.
- `09:00–17:00` менять не нужно. Если когда-нибудь захотим `09:00–18:00` — это допустимо, но требует синхронного изменения спецификации и ADR, потому что проверяется согласованность «решение → спецификация → код → тест».
- Текущий каркас уже удовлетворяет машинной части: `Dockerfile` в корне, `ENV PORT=8080` и `ENTRYPOINT` в нём, `PORT` читается в `cmd/server/main.go`, `/` отдаёт SPA с `200`.
- Риски, за которыми стоит следить (их ловит только автопроверка, и падение будет неинформативным):
  - `GET /` не должен отдавать `404`/`500` — SPA-fallback обязан отвечать `200` на любой неизвестный путь;
  - контейнер должен стартовать без внешних сервисов: healthcheck ждёт до ~10 минут, но зависимости от БД или миграций сломают проверку;
  - нельзя удалять `Dockerfile` из корня и нельзя менять/переименовывать workflow или репозиторий.
- Пункты про ADR, `GLOSSARY.md`, карту решений, release-please и «одну команду проверок» автоматически не проверяются, но входят в приёмку наставником.

## 8. Что проверить не удалось

- **Страница проекта на ru.hexlet.io недоступна публично.** `https://ru.hexlet.io/projects/386` → `404` (SPA-оболочка), `https://ru.hexlet.io/robots.txt` содержит `Disallow: /projects/*`. Поэтому текст задания взят не со страницы курса, а из каркаса проверки (`__data__/steps/*.md`, `__data__/checklist.md`) — это тот же источник, который Хекслет рендерит в задании. Формально: страница курса как первоисточник не проверена.
- **Связь нашего `HEXLET_ID` с конкретным образом не подтверждена через API.** `https://hexlet.io/api/user_project_github_workflow/project_members/1.json` без авторизации → `404`. Соответствие образу `ai_assisted_development_calendar_slot_project_ru` выведено по совпадению содержимого (название проекта, шаги, скиллы) — это вывод, а не прямое доказательство.
- **Логи прогонов action-а закрыты авторизацией.** Публично доступны только метаданные прогонов и аннотации; фактический stdout тестов посмотреть нельзя. Для нас это неважно: тест в образе один и он прочитан.
- **Исходники каркаса в GitLab** (`gitlab.hexlet.io/hexlethq/projects/ru/ai_assisted_development_calendar_slot_project`, виден в `.git/config` внутри образа) недоступны.
- **Образ может обновиться.** `last_updated` — 2026-11-24; перед сдачей стоит перечитать `__tests__/` и `__data__/steps/` (команды в разделе 9).

## 9. Как перепроверить

```bash
docker pull hexletprojects/ai_assisted_development_calendar_slot_project_ru:latest
docker run --rm hexletprojects/ai_assisted_development_calendar_slot_project_ru:latest \
  cat /project/__tests__/00-smoke.spec.ts
docker run --rm hexletprojects/ai_assisted_development_calendar_slot_project_ru:latest \
  cat /project/__data__/review-checklist.md
```

Без Docker то же самое достаётся из слоя `sha256:665c3a978e2b1860da359374e9ad81acee4001be9735bf85293a171d31ac8b40` через анонимный токен `auth.docker.io`.

## Источники

| Утверждение | Ссылка |
|---|---|
| Workflow вызывает `hexlet/project-action@release` с `hexlet-id` | https://raw.githubusercontent.com/Hexlet/project-action/main/examples/hexlet-check.yml |
| Action — node24, точки входа `dist/run-tests` и `dist/run-post-actions` | https://raw.githubusercontent.com/Hexlet/project-action/main/action.yml |
| Порядок работы action-а: образ, копирование кода в `code/`, compose, вердикт по exit code | https://raw.githubusercontent.com/Hexlet/project-action/main/src/index.js |
| API-адреса Хекслета для данных участника и вердикта | https://raw.githubusercontent.com/Hexlet/project-action/main/src/routes.js |
| Тесты не прогоняются до ревью, предупреждение `Tests will run during review step` | https://help.hexlet.io/project-work/avtoproverka-proektov |
| Образ проверки публичный, дата обновления | https://hub.docker.com/v2/repositories/hexletprojects/ai_assisted_development_calendar_slot_project_ru/ |
| Манифест и слой с каркасом проверки | https://registry-1.docker.io/v2/hexletprojects/ai_assisted_development_calendar_slot_project_ru/manifests/latest |
| Автопроверка = `Dockerfile` + `PORT` + `GET /` → `200`; про контракт не знает | `__data__/checklist.md`, `__data__/review-checklist.md`, `README.md` внутри образа (см. раздел 9) |
| Часы, часовой пояс, начало окна, шаг, пути и методы — на выбор студента | `__data__/steps/05-intro.md`, `__data__/steps/40-spec.md` внутри образа |
| `Dockerfile` в корне, старт по `PORT`, публичная ссылка в README | `__data__/steps/60-deploy.md` внутри образа |
| Эталон использует 09:00–18:00 UTC и окно с завтрашнего дня | `code/docs/adr/0002-booking-window.md` внутри образа |
| Зелёная проверка при других часах и другом контракте | https://github.com/frostiks777/ai-for-developers-project-386/actions/runs/37510660813, https://github.com/Vladimir226/ai-for-developers-project-386/actions/runs/42471176385 |
| Страницы проектов закрыты от индексации | https://ru.hexlet.io/robots.txt |
