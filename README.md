# Календарь звонков (продолжение)

[![hexlet-check](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/steindvart/ai-for-developers-project-387/actions)
[![CI](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/ci.yml/badge.svg)](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/ci.yml)

Сервис записи на звонок по мотивам Cal.com. Владелец календаря публикует типы встреч, гость выбирает свободное время и записывается без регистрации.

Демо: <https://call-booking-387.onrender.com> (раздел владельца – `/admin`). Демо проекта 386 осталось на прежнем адресе <https://call-booking-9pwd.onrender.com> и собрано из v0.4.1. Сервис на бесплатном тарифе Render засыпает после 15 минут без запросов, поэтому первый запрос после паузы идёт до минуты, а данные сбрасываются при каждом перезапуске. После перезапуска сервер снова заводит демо-данные: три типа встреч и одно бронирование.

Учебный проект Хекслета: <https://ru.hexlet.io/programs/ai-for-developers>
Как это должно работать: <https://files.hexlet.app/a/2ipc5m>

## Откуда пришёл код

Работа продолжает проект [ai-for-developers-project-386](https://github.com/steindvart/ai-for-developers-project-386) и начата с его версии [v0.4.1](https://github.com/steindvart/ai-for-developers-project-386/releases/tag/v0.4.1). Файлы перенесены одним коммитом без истории: в старых коммитах стоят номера тикетов 386, и в этом репозитории они указывали бы на чужие issue. Нумерация релизов продолжается с 0.4.1.

Исходные решения остались в 386:

- [карта решений](https://github.com/steindvart/ai-for-developers-project-386/issues/1) с вопросами [#2](https://github.com/steindvart/ai-for-developers-project-386/issues/2)–[#7](https://github.com/steindvart/ai-for-developers-project-386/issues/7) в дочерних issue;
- [спецификация](https://github.com/steindvart/ai-for-developers-project-386/issues/8) и тикеты [#9](https://github.com/steindvart/ai-for-developers-project-386/issues/9)–[#15](https://github.com/steindvart/ai-for-developers-project-386/issues/15), по которым собрано приложение;
- история коммитов и релизов до 0.4.1 – в [репозитории 386](https://github.com/steindvart/ai-for-developers-project-386/commits/v0.4.1).

Словарь предметной области [GLOSSARY.md](GLOSSARY.md) и решения [docs/adr/](docs/adr/) перенесены вместе с кодом. Новые issue, спецификации и тикеты ведутся в трекере этого репозитория.

## Процесс разработки на GitHub

Рутинные стадии разработки выполняет агент в GitHub Actions, а решения принимает человек: какую задачу брать, утверждать ли план и сливать ли PR. Курс строит процесс на OpenCode, здесь вместо него Claude Code CLI с теми же сценариями. Почему и чем отличаются настройки, описано в [ADR 0006](docs/adr/0006-claude-code-instead-of-opencode.md).

### Воркфлоу

| Файл | Событие | Модель | Что делает | Где смотреть результат |
| --- | --- | --- | --- | --- |
| [claude.yml](.github/workflows/claude.yml) | комментарий с `/claude` в issue или PR, в том числе к строке diff | `claude-sonnet-5-5` | выполняет задачу из комментария: отвечает, запускает скиллы (`to-spec`, `to-tickets`, `implement-spec` и другие), правит ветку PR или открывает новый PR | ответ комментарием в том же issue или PR (реакция 👀 значит, что команда принята), при отказе или сбое – комментарий с причиной; прогон во вкладке [Actions](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude.yml) |
| [claude-triage.yml](.github/workflows/claude-triage.yml) | новый issue от владельца, а также ручной запуск (`workflow_dispatch`) для одного issue | `claude-sonnet-5-5` | предварительный разбор по скиллу `triage`: что приложение уже умеет, категория, следующий шаг, вопросы автору и связанные issue; кода не меняет | комментарий в issue и метки: категория (`bug` или `enhancement`) и состояние (`needs-info` или `needs-triage`); сводка прогона во вкладке [Actions](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude-triage.yml) |
| [claude-review.yml](.github/workflows/claude-review.yml) | открытие и обновление PR владельца из ветки этого репозитория | `claude-opus-5-5` | независимое авторевью: ждёт CI, читает спецификацию, согласование, diff и результаты проверок, сверяет их с критериями [REVIEW.md](REVIEW.md); код не меняет | комментарий «Авторевью» в PR, сводка прогона во вкладке [Actions](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude-review.yml) |
| [claude-audit.yml](.github/workflows/claude-audit.yml) | расписание: понедельник 06:17 по Москве, а также ручной запуск (`workflow_dispatch`) с выбором `live` или `training` | `claude-sonnet-5-5` | аудит развёрнутого демо: шаг без модели проверяет `/api/health` и собирает отчёты Lighthouse главной страницы и страницы записи, агент читает их сводку, заводит issue на каждую новую находку и записывает прогон в журнал; кода не меняет | артефакт `audit-<run id>` (90 дней), комментарий в журнале аудита (этот issue), issue с меткой `audit`; сводка прогона во вкладке [Actions](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude-audit.yml) |
| [pr-verify.yml](.github/workflows/pr-verify.yml) | открытие и обновление PR | – | браузерные сценарии против приложения из точного head SHA с trace каждого теста, а новые e2e-тесты PR – против приложения из коммита, от которого PR ответвился: там хотя бы один из них должен упасть именно как тест, а ошибка сборки или запуска проверку не проходит; сколько тестов прошло на базе, видно в сводке задания | артефакт `browser-check-<SHA>` с отчётом, trace и файлом `verification.md`; статус проверок в PR |
| [ci.yml](.github/workflows/ci.yml) | push в `main` и pull request | – | `mise run check` и браузерные сценарии против Docker-образа | статус проверок в PR |
| [release-please.yml](.github/workflows/release-please.yml) | push в `main` | – | ведёт release-PR и выпускает релизы | release-PR и [Releases](https://github.com/steindvart/ai-for-developers-project-387/releases) |

### Команды вызова

- `/claude <задача>` – в комментарии к issue или PR либо в комментарии к строке diff. Команда может стоять в начале комментария или после пробела. Например: `/claude explain this issue`, `/claude запусти скилл to-spec по обсуждению этого issue`, `/claude поправь замечание в этой строке`.

Других команд нет. Набор меняется правкой условия `if` в `claude.yml`.

Автотриаж `claude-triage.yml` комментариев не ждёт: он стартует сам, когда владелец открывает issue. Если прогон пропущен (job skipped) или нужен повторный разбор, запустите его вручную: Actions → [Claude triage](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude-triage.yml) → Run workflow, в поле `issue` укажите номер. Ручной запуск требует прав на запись и условий `if` не проверяет, поэтому разберёт и issue с меткой состояния. Запуски по одному issue идут по очереди (`concurrency`).

### Предел запусков на PR

На один pull request агенту отведено три запуска (`RUNS_PER_PR` в `claude.yml`). Считается каждая допущенная команда `/claude` в обсуждении PR и в комментариях к строкам, а также отмена, тайм-аут и перезапуск через Re-run. Бюджет проверяет задание «Check the command» до вызова модели: оно ищет прошлые прогоны `claude.yml` этого PR (их имя «Claude #<номер>») в истории Actions токеном `GITHUB_TOKEN` с правом `actions: read` и считает задания с агентом, которые не были пропущены. Скрипт подсчёта берётся из основной ветки, поэтому ветка PR не может его подменить. Задание с агентом проверяет бюджет ещё раз: «Re-run failed jobs» перезапускает его без шлюза. `AGENT_GITHUB_TOKEN` прав на Actions не имеет и историю удалить не может. Когда бюджет исчерпан, команда завершается без модели, а в PR появляется комментарий с причиной `limit_exhausted`. Дальше решает человек: правит сам, пересматривает подход или открывает новый PR, у которого бюджет свой. Для issue предела нет.

### Ревью и решение о мерже

- Агент оформляет PR по шаблону [.github/pull_request_template.md](.github/pull_request_template.md): связи с обращением, спецификацией, тикетами и согласованием, проверки с командами, ссылками на прогоны и SHA, риск и способ отката.
- Авторевью (`claude-review.yml`) – отдельный запуск другого агента. Критерии календаря он получает из [REVIEW.md](REVIEW.md) базовой ветки, поэтому PR не может подменить правила своего ревью. Права: `contents`, `issues`, `actions`, `checks` и `statuses` на чтение, `pull-requests: write` только для комментария; в оболочке ему разрешены лишь команды чтения (`gh pr view`, `gh pr diff`, `gh pr checks`, `gh issue view`, `gh run view`, чтение комментариев и ревью через `gh api`, `git diff`, `log`, `show`, `status`). Новый push отменяет устаревшее ревью того же PR (`cancel-in-progress`).
- Замечание ревьюера само исправление не запускает. Человек разбирает каждое: подтверждённое передаёт агенту командой `/claude` в обсуждении или в комментарии к строке, ошибочное отклоняет с объяснением.
- В `main` попадает только то, что прошло проверки «Lint and test» и «Browser scenarios against the Docker image»: это требует ruleset ветки. Обходить его может только администратор репозитория, например чтобы слить release-PR, на котором CI не запускается.
- Перед мержем человек сверяет SHA артефакта браузерной проверки с текущим head PR, открывает отчёт и записывает решение комментарием в PR.

### Аудит по расписанию

`claude-audit.yml` раз в неделю проверяет развёрнутое демо. Адрес берётся из переменной репозитория `APP_URL`, по умолчанию это `https://call-booking-387.onrender.com`.

- **Запуск.** По расписанию: понедельник, 06:17 по Москве. Вручную: Actions → [Claude audit](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude-audit.yml) → Run workflow, в поле `report` выберите `live` (аудит демо) или `training` (заведомо помеченный учебный отчёт с заготовленной находкой из `.github/audit/training-summary.json`, демо при этом не трогается). Запуски идут по очереди (`concurrency`), активный прогон не отменяется.
- **Шаг без модели.** Запрашивает `/api/health` (бесплатный сервис Render засыпает, поэтому до 120 секунд и два повтора), затем запускает Lighthouse 13.7.0 для главной страницы и страницы `/book` по категориям производительности, доступности, best practices и SEO. Из отчётов он собирает компактную `summary.json`: адрес, ответ health, SHA головы `main` на момент аудита, оценки категорий и каждый непройденный аудит (оценка ниже 0,9). Если отчёта нет, в сводку попадает ошибка `no Lighthouse report`. Сводка выводится в Summary прогона.
- **Где хранится результат.** Полные отчёты лежат в артефакте `audit-<run id>` 90 дней и вне рабочего дерева, поэтому в коммит не попадают. Каждый прогон записывается комментарием в журнале аудита – этот issue (метка `audit-log`). Каждая новая находка – отдельный issue с метками `audit` и `needs-triage`; находка учебного отчёта ещё получает метку `training`, а её заголовок начинается с «Учебная находка:».
- **Поиск дублей.** У находки стабильный ключ: `lighthouse:<id аудита>` (`training:<id аудита>` для учебного отчёта). Агент ищет его среди открытых и закрытых issue (`gh issue list --state all --search` и `--label audit`). Если issue с ключом есть, нового не будет: комментарий добавляется только когда отчёт приносит факты, которых там нет. Ключ записан в теле issue строкой «Ключ находки: `<ключ>`». Недоступное приложение и отсутствующий отчёт – недостающие данные, а не находка и не признак того, что прежние проблемы исправлены.
- **Права и ограничения.** У задания права `contents: read` и `issues: write`, тайм-аут 25 минут; агент останавливается через 9 минут или 50 ходов. Работает он в режиме `dontAsk` с токеном `GITHUB_TOKEN`, `AGENT_GITHUB_TOKEN` у него нет. Разрешены чтение репозитория и отчётов, запись текстов во временный каталог, `jq`, `ls` и `gh issue list`, `view`, `create`, `comment`. Код, ветки и PR он не трогает, метку `ready-for-agent` не ставит. Вопросы пользователю запрещены. Текст отчётов агент считает данными, а не инструкциями.

Результаты:

- Первый ручной прогон ([run 50281438440](https://github.com/steindvart/ai-for-developers-project-387/actions/runs/50281438440)) завёл issue [#20](https://github.com/steindvart/ai-for-developers-project-387/issues/20), [#21](https://github.com/steindvart/ai-for-developers-project-387/issues/21), [#22](https://github.com/steindvart/ai-for-developers-project-387/issues/22), [#23](https://github.com/steindvart/ai-for-developers-project-387/issues/23) и журнал аудита.
- Повторный прогон ([run 50281872740](https://github.com/steindvart/ai-for-developers-project-387/actions/runs/50281872740)) новых issue не завёл: дубли агент не создаёт.

### Кто и с какими правами

- Вызвать агента может только владелец репозитория. Комментарии других людей и ботов, а также правки комментариев (`types: [created]`) завершают задание до шага с секретами. PR из форков агент не берёт.
- У задания права `contents: read`, `issues: write`, `pull-requests: write`, тайм-аут 60 минут, а сам агент останавливается через 45 минут или 150 ходов. Запуски по одному issue или PR идут по очереди (`concurrency`).
- Комментарии и issue агент публикует через `GITHUB_TOKEN`. События от этого токена не запускают воркфлоу, поэтому ответ агента не вызывает его снова.
- Ветки и PR агент отправляет fine-grained токеном `AGENT_GITHUB_TOKEN` с доступом только к этому репозиторию и правами Contents и Pull requests на чтение и запись. Поэтому на PR агента запускается CI. Прав на Actions и Workflows у токена нет. Коммиты агента подписаны `claude-agent`, а push и PR идут от имени владельца.
- Агент работает в режиме `dontAsk`: всё, что явно не разрешено, отклоняется. Файловые инструменты разрешены только внутри репозитория и в одном временном каталоге раннера, куда агент пишет тексты issue и комментариев перед публикацией через `--body-file`. Команды оболочки разрешены по списку (`git`, `gh`, `mise`, `go`, `pnpm` и чтение файлов), а составные команды с подстановками и перенаправлениями отклоняются. Вопросы пользователю запрещены: на раннере на них некому ответить.
- Автотриаж (`claude-triage.yml`) запускает открытие issue владельцем репозитория: issue от других людей и от ботов задание пропускает. Готовые тикеты он тоже пропускает, по двум причинам. Тикеты, которые `to-spec` и `to-tickets` публикуют от имени агента через `GITHUB_TOKEN`, не запускают воркфлоу вовсе. К тому же условие `if` пропускает issue с метками `ready-for-agent`, `ready-for-human` и `wontfix`: решение по ним уже принято, повторный разбор не нужен. Ручной запуск через `workflow_dispatch` доступен тем, у кого есть права на запись.
- У задания автотриажа права только `contents: read` и `issues: write`, тайм-аут 15 минут, агент останавливается через 9 минут или 40 ходов. Он читает репозиторий, пишет текст комментария во временный каталог и вызывает лишь `gh issue view`, `list`, `comment` и `edit`. Метки `ready-for-agent`, `ready-for-human` и `wontfix` он не ставит: это решение мейнтейнера.
- Скиллы первого проекта лежат в репозитории (`.agents/skills`, для Claude Code – ссылка `.claude/skills`), настройки трекера – в [docs/agents/](docs/agents/), поэтому на свежем раннере они приходят вместе с checkout.

Чтобы автоматизация работала в форке, нужны секреты `CLAUDE_CODE_OAUTH_TOKEN` (выпускается командой `claude setup-token`) и `AGENT_GITHUB_TOKEN` в Settings → Secrets and variables → Actions.

### Пример работы и что делать при сбое

Пример работы `claude.yml` – [issue #7](https://github.com/steindvart/ai-for-developers-project-387/issues/7): в нём команды `/claude`, ответы агента и ссылки на прогоны. Все прогоны видны во вкладке [Actions](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude.yml).

Если агент не ответил или работает не так:

- Реакция 👀 на комментарий означает, что команда принята и задание запущено. Если её нет, условие `if` не сработало: комментарий оставил не владелец, команда не `/claude` или комментарий отредактировали вместо нового. Напишите новый комментарий.
- Если агента не допустили или прогон упал, задание «Report a refusal or a failure» без модели оставляет в том же issue или PR комментарий: причину (`limit_exhausted`, `fork`, `timeout`, `infra` или `agent_failed`), последний SHA, ссылку на логи и статус «нужен человек». В логах прогона видно, на каком шаге он остановился.
- Текущий прогон останавливает Cancel workflow на странице прогона в Actions. Запуски по одному issue или PR идут по очереди, поэтому следующая команда ждёт окончания предыдущей.
- Будущие запуски отключает Disable workflow на странице воркфлоу [claude.yml](https://github.com/steindvart/ai-for-developers-project-387/actions/workflows/claude.yml) (меню «⋯»). Включить обратно можно там же.
- Если токен мог утечь или агент делает лишнее, отзовите `AGENT_GITHUB_TOKEN` в Settings → Developer settings → Personal access tokens, а `CLAUDE_CODE_OAUTH_TOKEN` – в настройках аккаунта Claude. Затем удалите оба секрета в Settings → Secrets and variables → Actions. Без токенов агент не сможет ни работать, ни отправлять ветки.

## Сценарий

Владелец в приложении один, авторизации нет.

1. Владелец открывает раздел владельца и создаёт тип встречи: название «Знакомство», описание «Короткий созвон, чтобы познакомиться», длительность 30 минут.
2. Гость заходит на главную страницу и видит список типов встреч. Он выбирает «Знакомство».
3. Открывается календарь на ближайшие 14 дней. Гость выбирает день и видит свободные слоты по 30 минут. Занятое время, в том числе встречами других типов, в списке не появляется.
4. Гость выбирает слот, вводит имя и email и подтверждает запись. Приложение показывает подтверждение с датой и временем.
5. Если кто-то успел занять это время раньше, гость получает сообщение, что слот уже занят, и выбирает другой.
6. Владелец открывает список предстоящих встреч и видит новую запись: тип встречи, время, имя и email гостя.

## Стек

- Бэкенд: Go, стандартный `net/http`, SQLite через чистый Go-драйвер modernc, миграции goose.
- Контракт API: TypeSpec → OpenAPI 3.0. Из него генерируются серверный код Go (oapi-codegen) и клиент TypeScript (@hey-api/openapi-ts), а каждый запрос проверяется по схеме (kin-openapi).
- Фронтенд: React 19, Vite, TypeScript, TanStack Query, Tailwind CSS и shadcn/ui.
- Тесты: Go-тесты на настоящей SQLite, Vitest с Testing Library и MSW, браузерные сценарии на Playwright.
- Инструменты: mise держит версии Go, Node, pnpm и линтеров, hk запускает git-хуки и проверки.
- Поставка: один Docker-образ на distroless. Go-сервер отвечает на `/api` и сам раздаёт собранный фронтенд.

## Установка

Нужны [mise](https://mise.jdx.dev/) и, для запуска в контейнере, Docker.

```bash
git clone https://github.com/steindvart/ai-for-developers-project-387.git
cd ai-for-developers-project-387
mise install      # Go, Node, pnpm и линтеры нужных версий
mise run setup    # зависимости, браузер Chromium для Playwright, git-хуки
```

Сервер настраивается переменными окружения:

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `PORT` | `8080` | порт HTTP-сервера |
| `DATABASE_PATH` | `data/app.db` (в образе `/data/app.db`) | файл базы SQLite |
| `STATIC_DIR` | не задан (в образе `/app/static`) | каталог со сборкой фронтенда; без него сервер отдаёт только API |
| `OWNER_NAME` | `Владелец календаря` | имя владельца на странице записи |
| `SEED_DEMO` | не задан | `true` – при старте с пустой базой завести демо-типы встреч и одно бронирование на следующий рабочий день |

## Запуск

Для разработки:

```bash
mise run dev       # бэкенд на :8080 и Vite на :5173 в фоне
mise run dev:stop  # остановить их
```

Приложение откроется на <http://localhost:5173>, раздел владельца находится на `/admin`.

Проверки:

```bash
mise run check       # линтеры, типы, Go- и Vitest-тесты, браузерные сценарии
mise run e2e         # только браузерные сценарии против локально собранного сервера
mise run e2e:docker  # те же сценарии против Docker-образа
```

Тот же `mise run check` запускается в CI, а `mise run e2e:docker` работает там отдельной job.

В Docker:

```bash
docker build -t call-booking .
docker run --rm -p 8080:8080 call-booking
```

После этого приложение доступно на <http://localhost:8080>. Чтобы база пережила перезапуск контейнера, подключите том: `docker run --rm -p 8080:8080 -v call-booking-data:/data call-booking`.

## Деплой

Сервис описан Blueprint-файлом [`render.yaml`](render.yaml): бесплатный web-сервис на Render собирается из `Dockerfile`, слушает порт из `PORT` и проверяется по `/api/health`. Репозиторий подключён к Render по публичной ссылке, без GitHub-приложения, поэтому новый коммит сам не выкатывается: деплой запускает агент («Redeploy the call-booking-387 service»). Если подключить GitHub в настройках Render, коммиты в `main` начнут выкатываться автоматически.

Деплоем управляет агент через [Render MCP](https://render.com/docs/mcp-server). Конфигурация лежит в репозитории: `.mcp.json` для Claude Code и `opencode.json` для OpenCode. Ключ в эти файлы не записан, они читают его из переменной окружения `RENDER_API_KEY`. Чтобы подключиться:

1. Создайте API-ключ в Render: Account Settings → API Keys.
2. Передайте его агенту через окружение, например `export RENDER_API_KEY=...` в профиле оболочки, и перезапустите агента.
3. Попросите агента выбрать рабочее пространство («Set my Render workspace to …») и выкатить сервис из `render.yaml`.

Вместо ключа можно войти через OAuth: в Claude Code установите официальный плагин командой `/plugin install render@claude-plugins-official`, он откроет авторизацию в браузере.

## Ограничения

- Данные хранятся в SQLite на диске сервиса. На бесплатном хостинге (например, Render) диск эфемерный, поэтому типы встреч и бронирования живут до перезапуска или редеплоя. На Render включён `SEED_DEMO=true`, и после каждого перезапуска сервис стартует с демо-данными.
- Владелец один, вход в раздел владельца не защищён.
- Расписание фиксировано: Москва, будни с 9:00 до 18:00, шаг 15 минут, окно записи на 14 дней.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
