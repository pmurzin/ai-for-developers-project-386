# Release Please для одного Go+React-приложения

> Throwaway research, 2026-12-20. Исследованы только первоисточники: репозитории `googleapis/release-please` и `googleapis/release-please-action`, спецификация Conventional Commits и GitHub Docs. Версия закреплённого ниже action — `v5.0.4`; в его состав входит `release-please` `17.13.1` ([changelog action](https://github.com/googleapis/release-please-action/blob/v5.0.4/CHANGELOG.md#L3-L8), [package.json](https://github.com/googleapis/release-please-action/blob/v5.0.4/package.json#L30-L33)).

## Краткая рекомендация

Для этого репозитория рекомендуется **basic/standalone configuration** (то, что в обсуждении названо «simple mode») с **`release-type: go`**:

- один версионируемый результат — один Go-бинарник и один Docker-образ, а не два independently releasable пакета;
- один корневой `CHANGELOG.md`;
- никаких `release-please-config.json`, `.release-please-manifest.json` и `version.txt`;
- первый релиз при отсутствии предыдущего — `1.0.0`, git tag и GitHub Release — `v1.0.0`;
- `package.json` остаётся служебным манифестом private npm workspace и не становится источником версии приложения;
- release-please в выбранной конфигурации меняет в release PR **только `CHANGELOG.md`**;
- Docker image tags и `api/main.tsp` автоматически не меняются; их связывание с релизом требует отдельных решений, описанных ниже.

Официальный README action прямо противопоставляет задание `release-type` как самый простой вариант без дальнейшей настройки и manifest config как advanced-вариант ([Basic Configuration](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#basic-configuration), [Advanced Release Configuration](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#advanced-release-configuration)). Manifest изначально предназначен для monorepo, но официально поддерживает и один артефакт; поэтому Go+React само по себе не требует manifest ([manifest-releaser.md](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md#manifest-driven-release-please)).

## 1. Термины: basic mode не равен `release-type: simple`

Это независимые оси конфигурации:

| Способ запуска | Стратегия | Что получается |
|---|---|---|
| Basic/standalone: задан action input `release-type` | `go` | **Выбранный вариант:** корневой `CHANGELOG.md`, git tag, GitHub Release |
| Basic/standalone | `simple` | `CHANGELOG.md` **и существующий `version.txt`** |
| Manifest: `release-type` не задан, читаются два JSON-файла | `go` | `CHANGELOG.md`, версии в manifest, при настройке — `extra-files` |
| Manifest | `simple` | То же, но плюс `version.txt` |

В исходнике action ветвление однозначное: при непустом `release-type` вызывается `Manifest.fromConfig(...)`; иначе — `Manifest.fromManifest(...)` с `release-please-config.json` и `.release-please-manifest.json` ([`src/index.ts`, строки 88–133](https://github.com/googleapis/release-please-action/blob/v5.0.4/src/index.ts#L88-L133)). Поэтому наличие двух JSON-файлов в выбранном basic mode не требуется. Более того, при manifest-альтернативе нельзя оставить `release-type` в `with`: это переключит action обратно на `fromConfig`, и advanced-конфигурация не будет прочитана.

### Что обновляют подходящие стратегии

| `release-type` | Подтверждённое поведение | Оценка для репозитория |
|---|---|---|
| `go` | Создаёт при отсутствии/обновляет `CHANGELOG.md`; отдельный Go version file обновляется только если он явно задан конфигурацией ([`go.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/go.ts)) | **Подходит:** версия принадлежит всему приложению, лишних файлов нет |
| `simple` | Обновляет `CHANGELOG.md` и `version.txt`; для `version.txt` стоит `createIfMissing: false`, то есть файл должен уже существовать ([`simple.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/simple.ts)) | Возможен, но добавляет файл без практической пользы для этого проекта |
| `node` | Обновляет `package.json`, `package-lock.json`/`npm-shrinkwrap.json`, при наличии `samples/package.json` и `changelog.json`, а также `CHANGELOG.md` ([`node.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/node.ts)) | Не рекомендуется: приложение не публикуется в npm, а React — часть одного deployable, а не самостоятельный пакет |

Официальный список также описывает `go` как репозиторий с `CHANGELOG.md`, `simple` — как репозиторий с `version.txt` и `CHANGELOG.md`, `node` — как репозиторий с `package.json` и `CHANGELOG.md` ([README release-please](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#strategy-language-types-supported)).

**Вывод:** «simple mode уже решён» следует реализовать как basic action configuration с `release-type: go`, а не как `release-type: simple`.

## 2. Рекомендуемая пошаговая настройка

### Шаг 1. Разрешить Actions создавать PR

Включить **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**. GitHub Docs указывает, что эта настройка управляет возможностью `GITHUB_TOKEN` создавать и утверждать PR; для нового репозитория в личном аккаунте по умолчанию она выключена, в организации может наследоваться ([GitHub Docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests)).

Локальная проверка первоисточника через GitHub API на 2026-12-20 дала `can_approve_pull_request_reviews: false` и `default_workflow_permissions: read` для этого репозитория ([repository Actions permissions API](https://api.github.com/repos/pmurzin/ai-for-developers-project-386/actions/permissions/workflow)). Следовательно, **перед первым запуском настройку нужно включить**. Явные `permissions` в workflow всё равно необходимы; одних их при выключенной repo setting недостаточно.

### Шаг 2. Добавить только `.github/workflows/release-please.yml`

```yaml
name: release-please

on:
  push:
    branches:
      - main

permissions:
  contents: write
  issues: write
  pull-requests: write

jobs:
  release-please:
    runs-on: ubuntu-latest
    steps:
      - name: Run Release Please
        id: release
        uses: googleapis/release-please-action@27f1e904f8f8f51ba798e71484ab92895a74d0dc # v5.0.4
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          release-type: go
```

Проверка версии и SHA:

- `v5.0.4` опубликована 2026-12-18 и является latest на дату исследования ([официальный release](https://github.com/googleapis/release-please-action/releases/tag/v5.0.4));
- tag `v5.0.4` указывает непосредственно на полный commit SHA `27f1e904f8f8f51ba798e71484ab92895a74d0dc` ([commit](https://github.com/googleapis/release-please-action/commit/27f1e904f8f8f51ba798e71484ab92895a74d0dc));
- README этой версии всё ещё показывает примеры `@v4`, но `action.yml` в самом tag `v5.0.4` использует `node24`; здесь сознательно закреплён реальный release commit, а не скопирован устаревший пример ([`action.yml`](https://github.com/googleapis/release-please-action/blob/v5.0.4/action.yml), [changelog перехода v5 на Node 24](https://github.com/googleapis/release-please-action/blob/v5.0.4/CHANGELOG.md#L31-L40)).

Набор `contents: write`, `issues: write`, `pull-requests: write` повторяет официальную конфигурацию action ([Workflow Permissions](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#workflow-permissions)). `token` по умолчанию и так равен `${{ github.token }}`, но явное `${{ secrets.GITHUB_TOKEN }}` оставлено для читаемости; это подтверждённый input и default в [`action.yml`](https://github.com/googleapis/release-please-action/blob/v5.0.4/action.yml). Checkout для самого action не нужен: официальный basic example его не использует, action работает через GitHub API ([Basic Configuration](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#basic-configuration)).

`id: release` не обязателен для базового релиза, но бесплатно оставляет точку расширения: после создания релиза доступны `release_created`, `tag_name`, `version`, `major`, `minor`, `patch`, `sha` и другие outputs ([Root component outputs](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#root-component-outputs)).

### Шаг 3. Получить первый release PR с версией `1.0.0`

В выбранной Go-стратегии базовая начальная версия при отсутствии предыдущего релиза — `1.0.0` ([`BaseStrategy.initialReleaseVersion`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts), в bundled-коде закреплённого action — [строки 38660–38665](https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L38660-L38665)). GitHub API на дату исследования возвращает для репозитория пустой список tags ([tags API](https://api.github.com/repos/pmurzin/ai-for-developers-project-386/tags)), поэтому постоянный `release-as` в workflow **не нужен**.

После merge workflow в `main` и появления подходящего Conventional Commit action создаст release PR. `CHANGELOG.md` заранее создавать не нужно: Go-стратегия задаёт для него `createIfMissing: true` ([`go.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/go.ts)).

Если версию всё же потребуется задать явно, официальный одноразовый механизм — footer `Release-As: 1.0.0` в теле коммита ([README release-please](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#how-do-i-change-the-version-number)). Не рекомендуется оставлять `release-as: 1.0.0` в workflow навсегда: конфигурационный `releaseAs` имеет приоритет при каждом построении новой версии ([`BaseStrategy.buildNewVersion`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts)); документация manifest прямо предупреждает, что постоянный `release-as` надо удалить или повысить после релиза ([manifest-releaser.md](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md)).

### Шаг 4. Merge release PR и создание релиза

Release PR обновляется по мере поступления новых коммитов. После его merge release-please создаёт git tag и GitHub Release на его основе; поддерживаются squash merge и merge commit ([README release-please, «What's a Release PR?»](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#whats-a-release-pr)). В basic action configuration `include-component-in-tag` по умолчанию `false` ([`action.yml`](https://github.com/googleapis/release-please-action/blob/v5.0.4/action.yml)), а `v` в tag включено базовой стратегией по умолчанию ([`base.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts)); поэтому ожидаемый tag — `v1.0.0`.

## 3. Какие файлы добавляем мы, а какие меняет release-please

### Выбранный basic mode + `release-type: go`

**Новые/изменяемые настройкой файлы:**

- добавить: `.github/workflows/release-please.yml`;
- изменить в репозитории: ничего обязательного;
- не добавлять: `release-please-config.json`, `.release-please-manifest.json`, `version.txt`, начальный `CHANGELOG.md`;
- не менять ради release-please: `package.json`, `package-lock.json`, `web/package.json`, `api/main.tsp`, `openapi/openapi.yaml`, generated Go/TS SDK, `.github/workflows/ci.yml`;
- `.github/workflows/hexlet-check.yml` не затрагивается.

**Файлы в release PR, создаваемые/изменяемые release-please:**

- только корневой `CHANGELOG.md`.

**После merge release PR, уже не файлами в PR:**

- git tag `vX.Y.Z`;
- GitHub Release с release notes из changelog ([README release-please](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#whats-a-release-pr)).

### Если выбрать `release-type: simple` вместо `go`

Тогда отдельно нужно заранее добавить `version.txt`, а release-please будет менять в release PR `version.txt` и `CHANGELOG.md` ([`simple.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/simple.ts)). Это другая стратегия, не выбранный basic mode сам по себе.

## 4. `GITHUB_TOKEN`: права и ограничения триггеров

### Актуальное поведение GitHub

GitHub Docs на дату исследования формулирует правило с исключениями ([«Triggering a workflow from a workflow»](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow)):

1. `workflow_dispatch` и `repository_dispatch` всегда создают runs.
2. Если workflow с `GITHUB_TOKEN` создаёт или обновляет PR, события `pull_request` с activity types `opened`, `synchronize`, `reopened` **создают workflow runs в состоянии `approval-required`**. Пользователь с write access должен нажать **Approve workflows to run**.
3. Другие `pull_request` activity types (`labeled`, `edited`, `closed`) runs не создают.
4. Остальные события, созданные через `GITHUB_TOKEN`, новый run не запускают: пример в Docs — push, а значит отдельный workflow на `push` tag или `release: created` после действий release-please с этим token автоматически не стартует.
5. GitHub App installation token или PAT позволяет событиям запускать workflows; для `pull_request` такие runs идут автоматически, без описанного approval prompt ([тот же раздел GitHub Docs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow)).

README action содержит более старое и широкое утверждение, что ресурсы, созданные с `GITHUB_TOKEN`, вообще не запускают будущие workflows, и рекомендует PAT для CI на release PR ([Other Actions on Release Please PRs](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#other-actions-on-release-please-prs)). **Для поведения платформы здесь приоритет отдан актуальным GitHub Docs:** для `opened`/`synchronize`/`reopened` уже есть явное исключение с approval-required. Это не противоречие, которое нужно «исправлять» PAT: для минимальной настройки достаточно `GITHUB_TOKEN` плюс ручное одобрение runs, если такие checks вообще настроены на `pull_request`.

Важно для Docker: запуск, стартовавший по человеческому merge в `main`, уже выполняется. Поэтому последующие steps **того же workflow/job** после release-please могут опубликовать образ при `release_created`; ограничение относится к попытке запустить **новый** workflow через tag/release event, а не к продолжению текущего run.

## 5. Git tag/GitHub Release и Docker image tags

Release-please генерирует changelog, release PR, версию, tag и GitHub Release; он не публикует пакеты в package managers и не занимается сложным branch management ([README release-please](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#release-please)). **Автоматической связи git tag ↔ Docker image tag нет.** Docker build/push и выбор image tags должен делать отдельный workflow/step.

Рекомендуемая связка при появлении задачи публикации образа:

1. Оставить у action `id: release`.
2. В том же запуске после action выполнять build/push только при `${{ steps.release.outputs.release_created == 'true' }}`.
3. Взять полную SemVer-версию из `steps.release.outputs.version` (`1.0.0`) и, при желании, git tag из `steps.release.outputs.tag_name` (`v1.0.0`). Это официально задокументированные outputs ([Root component outputs](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#root-component-outputs)).
4. Явно решить набор Docker tags: например, неизменяемый `1.0.0`, при необходимости `v1.0.0` и/или подвижный `latest`. Release-please сам ни один из них не создаёт.
5. Не рассчитывать на отдельный `release: created`/`push: tags` workflow с `GITHUB_TOKEN`: новый run будет подавлен правилом GitHub. Либо публиковать в том же run, либо использовать GitHub App/PAT по GitHub Docs.

Конкретные registry credentials, `packages: write` для GHCR и дополнительные pinned actions здесь намеренно не выдумываются: registry в задаче не задан. Базовый workflow релиза этих разрешений и шагов не требует.

## 6. `OpenAPI info.version`, `api/main.tsp` и generated files

### В выбранном basic mode

`release-type: go` не знает о TypeSpec и меняет только changelog ([`go.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/go.ts)). Поэтому:

- git tag/Docker tag приложения и OpenAPI `info.version` — независимые значения;
- release-please не меняет `api/main.tsp`, `openapi/openapi.yaml` и SDK;
- если `info.version` остаётся `1.0.0` как самостоятельная версия контракта, регенерация при каждом приложенческом релизе не нужна;
- если команда вручную меняет `api/main.tsp` в release PR, тогда регенерация обязательна по правилам репозитория, но это уже не автоматическое действие release-please.

Не следует обещать синхронизацию версии API в выбранной конфигурации. Если жёсткая автоматическая синхронизация `info.version` с версией Docker-образа является требованием, basic mode без дополнительной автоматизации не покрывает его; естественный встроенный механизм появляется в manifest-альтернативе ниже.

### Как это сделал бы `extra-files` + Generic updater

Официальная документация разрешает дополнительные файлы через `extra-files`; маркер `x-release-please-version` на строке заставляет заменить SemVer именно на этой строке, а объект с `"type": "generic"` принудительно выбирает Generic updater ([customizing.md, «Updating arbitrary files»](https://github.com/googleapis/release-please/blob/v17.13.1/docs/customizing.md#updating-arbitrary-files)). Реализация действительно ищет этот маркер и заменяет SemVer-совпадение на строке ([`generic.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/updaters/generic.ts)).

Для текущей строки TypeSpec маркировка выглядела бы так:

```typespec
@info(#{ version: "1.0.0" }) // x-release-please-version
```

При следующем release PR Generic updater заменил бы `1.0.0` новой версией. Без маркера произвольный SemVer в `.tsp` обновляться не должен. Но **одного маркера недостаточно**: в basic action inputs нет `extra-files`; список актуальных inputs содержит `release-type`, `release-as`, paths, token, пропуски операций и др., но не `extra-files` ([Action Inputs](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#action-inputs), [`action.yml`](https://github.com/googleapis/release-please-action/blob/v5.0.4/action.yml)). Поэтому этот пример относится только к manifest-альтернативе, а не к выбранной настройке.

### Нужно ли регенерировать OpenAPI и SDK

Да, если `api/main.tsp` изменился. Release-please формирует набор текстовых updates для changelog/strategy/`extra-files`; Generic updater не запускает `mise`, TypeSpec compiler или генераторы ([`base.ts`, обработка updates](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts), [`generic.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/updaters/generic.ts)). Следовательно, после обновления TypeSpec в release PR нужно отдельно:

```bash
mise run api:generate
# проверить diff сгенерированных файлов, затем:
mise run api:check
```

Получившиеся изменения `openapi/openapi.yaml` и Go/TS SDK нужно закоммитить в тот же release PR до merge. Даже если для конкретного изменения версии SDK в итоге не изменится, правильный источник обновления — генератор, а не ручное редактирование generated files. В выбранном basic mode release PR меняет только changelog, поэтому этот шаг автоматически не возникает.

## 7. Conventional Commits: changelog и SemVer

### Влияние на версию

При стандартном `versioning-strategy: default`:

- `fix:` — patch;
- `feat:` (и поддерживаемый кодом alias `feature:`) — minor;
- `!` после type/scope либо footer `BREAKING CHANGE:`/`BREAKING-CHANGE:` — major независимо от типа;
- если есть несколько коммитов, выигрывает наибольший уровень: breaking → major, иначе feature → minor, иначе patch.

Это подтверждается и README ([«How should I write my commits?»](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#how-should-i-write-my-commits)), и реализацией [`DefaultVersioningStrategy`](https://github.com/googleapis/release-please/blob/v17.13.1/src/versioning-strategies/default.ts). Сама спецификация определяет `!` и `BREAKING CHANGE`, допускает breaking change у любого типа и не придаёт прочим типам самостоятельного SemVer-значения ([Conventional Commits 1.0.0, Summary](https://www.conventionalcommits.org/en/v1.0.0/#summary), [Specification](https://www.conventionalcommits.org/en/v1.0.0/#specification)).

Примеры после `1.0.0`:

| Коммиты с прошлого релиза | Следующая версия |
|---|---:|
| `fix(api): ...` | `1.0.1` |
| `feat(api): ...` | `1.1.0` |
| `feat(api)!: ...` | `2.0.0` |
| `chore!: ...` или `chore: ...` + `BREAKING CHANGE: ...` | `2.0.0`; breaking note не скрыт |
| `perf: ...` | `1.0.1` |
| только `docs:`, `chore:`, `ci:` без breaking | нового релиза нет |

### Что видно в default changelog

Bundled-конфигурация именно закреплённого `v5.0.4` содержит ([`dist/index.js`, строки 18436–18452](https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L18436-L18452)):

- видимые: `feat`/`feature` → Features, `fix` → Bug Fixes, `perf` → Performance Improvements, `revert` → Reverts;
- скрытые: `docs`, `style`, `chore`, `refactor`, `test`, `build`, `ci`.

Breaking notes выводятся независимо от скрытости типа; transform специально сохраняет breaking changes ([`dist/index.js`, строки 18340–18364](https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L18340-L18364)). Если после фильтрации нет пользовательских записей, базовая стратегия пропускает release PR как `No user facing commits found` ([`base.ts`, `changelogEmpty` и проверка release notes](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts)). Поэтому серия только `docs`/`chore`/`ci`/`build` без breaking не создаёт release PR, tag, GitHub Release и, соответственно, повод для Docker publish.

`perf` и `revert` видимы, но не являются ни feature, ни breaking, поэтому default versioning даёт patch ([DefaultVersioningStrategy](https://github.com/googleapis/release-please/blob/v17.13.1/src/versioning-strategies/default.ts)).

### Явно отмеченное несоответствие про `deps`

README release-please в общем troubleshooting называет releasable units `feat`, `fix` и `deps` ([README](https://github.com/googleapis/release-please/blob/v17.13.1/README.md#step-1-ensure-releasable-units-are-merged)). Однако в default changelog map закреплённого action `deps` отсутствует, а выбранная Go-стратегия не добавляет собственного отображения ([default map](https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L18436-L18452), [`go.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/go.ts)). По коду `deps` без breaking будет отброшен transform как неизвестный тип ([transform](https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L18340-L18364)).

**Практический вывод:** для выбранной конфигурации не полагаться на `deps:` как на гарантированный самостоятельный повод для релиза. Если dependency update должен выпустить новый образ, оформлять его по фактическому пользовательскому эффекту (`fix:`/`perf:` и т. п.). Это зафиксированное расхождение README и bundled default config, а не пробел, который стоит скрывать.

## 8. Manifest-альтернатива (не применять в выбранной настройке)

Ниже — конкретный вариант только для случая, если автоматическое обновление `api/main.tsp` важнее решения остаться в basic mode. Официальная документация разрешает manifest и для одного артефакта ([manifest-releaser.md](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md#manifest-driven-release-please)).

### `release-please-config.json`

```json
{
  "release-type": "go",
  "include-component-in-tag": false,
  "packages": {
    ".": {
      "changelog-path": "CHANGELOG.md",
      "extra-files": [
        {
          "type": "generic",
          "path": "api/main.tsp"
        }
      ]
    }
  }
}
```

`"."` — официальный special case для корня репозитория; `changelog-path` по умолчанию и так `CHANGELOG.md`, здесь указан явно ([manifest-releaser.md](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md#configfile)). `include-component-in-tag: false` явно выбирает tag `v<version>` ([там же, «Subsequent Versions»](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md#subsequent-versions)).

### `.release-please-manifest.json`

```json
{}
```

Пустой manifest разрешён при первом запуске; release-please затем записывает версии пакетов в него в release PR ([manifest-releaser.md, «Manifest»](https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md#manifest)). При отсутствии предыдущего релиза базовая начальная версия Go-стратегии — `1.0.0` ([`base.ts`](https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts)).

### Дополнительные изменения и workflow

1. Добавить маркер в `api/main.tsp`:

   ```typespec
   @info(#{ version: "1.0.0" }) // x-release-please-version
   ```

2. Использовать тот же pinned action и permissions, но **удалить `with.release-type`**. Можно оставить defaults либо явно указать:

   ```yaml
   with:
     token: ${{ secrets.GITHUB_TOKEN }}
     config-file: release-please-config.json
     manifest-file: .release-please-manifest.json
   ```

   Это официальный advanced configuration ([README action](https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md#advanced-release-configuration)).

3. Release PR будет менять `CHANGELOG.md`, `.release-please-manifest.json`, `api/main.tsp`.
4. До merge в том же PR запустить `mise run api:generate`, проверить и закоммитить generated diff, затем `mise run api:check`.

**Ещё раз:** для выбранного basic mode эти два JSON-файла, маркер и этот дополнительный release-PR workflow не требуются. Не нужно добавлять их «про запас»: при наличии `release-type` action всё равно использует `fromConfig`, а не manifest files ([`src/index.ts`](https://github.com/googleapis/release-please-action/blob/v5.0.4/src/index.ts#L88-L133)).

## 9. Итоговый эксплуатационный сценарий

1. Включить **Allow GitHub Actions to create and approve pull requests**; сейчас API показывает, что она выключена.
2. Добавить только `.github/workflows/release-please.yml` из раздела 2 с SHA `27f1e904f8f8f51ba798e71484ab92895a74d0dc # v5.0.4` и `release-type: go`.
3. Merge настройки в `main`; продолжать использовать Conventional Commits.
4. При наличии видимых/releasable коммитов проверить release PR: версия `1.0.0`, только корневой `CHANGELOG.md`.
5. Если checks для PR созданы `GITHUB_TOKEN` и остановились в `approval-required`, пользователь с write access одобряет их; PAT не является обязательным по актуальным GitHub Docs.
6. Merge release PR; следующий запуск action в `main` создаёт `v1.0.0` и GitHub Release.
7. Для Docker позже добавить publish steps в тот же run с условием `release_created` и явными image tags из outputs.
8. Не ожидать изменений `api/main.tsp`, OpenAPI, SDK, `package.json` или `version.txt`. Если автоматическое обновление `info.version` станет обязательным, осознанно перейти на manifest-альтернативу и добавить регенерацию generated files в release PR.

## Источники

Все ссылки ниже — первоисточники; вторичные статьи не использовались.

1. Release Please, README `v17.13.1`: жизненный цикл release PR, Conventional Commits, `Release-As`, поддерживаемые стратегии, releasable units — https://github.com/googleapis/release-please/blob/v17.13.1/README.md
2. Release Please Action, README `v5.0.4`: basic/advanced configuration, inputs, permissions, outputs, token/trigger warning — https://github.com/googleapis/release-please-action/blob/v5.0.4/README.md
3. Release Please Action, официальный release `v5.0.4` — https://github.com/googleapis/release-please-action/releases/tag/v5.0.4
4. Закреплённый commit action `v5.0.4` — https://github.com/googleapis/release-please-action/commit/27f1e904f8f8f51ba798e71484ab92895a74d0dc
5. Release Please Action, `action.yml` `v5.0.4`: реальные inputs/defaults и Node runtime — https://github.com/googleapis/release-please-action/blob/v5.0.4/action.yml
6. Release Please Action, `src/index.ts` `v5.0.4`: выбор `fromConfig`/`fromManifest` — https://github.com/googleapis/release-please-action/blob/v5.0.4/src/index.ts
7. Release Please Action, `package.json` и changelog `v5.0.4`: версии `release-please` и Node 24 — https://github.com/googleapis/release-please-action/blob/v5.0.4/package.json и https://github.com/googleapis/release-please-action/blob/v5.0.4/CHANGELOG.md
8. Release Please Action, bundled default changelog config `v5.0.4` — https://github.com/googleapis/release-please-action/blob/v5.0.4/dist/index.js#L18320-L18452
9. Release Please, Go strategy — https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/go.ts
10. Release Please, Simple strategy — https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/simple.ts
11. Release Please, Node strategy — https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/node.ts
12. Release Please, Base strategy: начальная версия, пропуск пустого changelog, extra-files updates — https://github.com/googleapis/release-please/blob/v17.13.1/src/strategies/base.ts
13. Release Please, default SemVer strategy — https://github.com/googleapis/release-please/blob/v17.13.1/src/versioning-strategies/default.ts
14. Release Please, customizing и Generic updater — https://github.com/googleapis/release-please/blob/v17.13.1/docs/customizing.md и https://github.com/googleapis/release-please/blob/v17.13.1/src/updaters/generic.ts
15. Release Please, manifest configuration — https://github.com/googleapis/release-please/blob/v17.13.1/docs/manifest-releaser.md
16. Conventional Commits 1.0.0 — https://www.conventionalcommits.org/en/v1.0.0/
17. GitHub Docs, `GITHUB_TOKEN` и permissions — https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication
18. GitHub Docs, запуск workflow из workflow и актуальные исключения — https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow
19. GitHub Docs, разрешение Actions создавать/утверждать PR — https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests
20. GitHub API текущего репозитория: Actions permissions и tags — https://api.github.com/repos/pmurzin/ai-for-developers-project-386/actions/permissions/workflow и https://api.github.com/repos/pmurzin/ai-for-developers-project-386/tags
