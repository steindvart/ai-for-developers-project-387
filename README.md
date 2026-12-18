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

Рутинные стадии выполняют агенты в GitHub Actions, а решения принимает человек: он запускает разбор, утверждает спецификацию и сливает PR. Агент – Claude Code через [`anthropics/claude-code-action`](https://github.com/anthropics/claude-code-action), он работает по тем же скиллам из `.agents/skills`, что и локально.

1. Пользователь заводит issue с жалобой или идеей. Владелец репозитория ставит метку `agent:triage`.
2. Агент разбора ([agent-triage.yml](.github/workflows/agent-triage.yml)) читает issue и код. Если данных мало, он задаёт вопросы в комментарии и ставит `needs-info`. Иначе по скиллам `to-spec` и `to-tickets` он пишет спецификацию с меткой `spec` и тикеты к ней: спецификация становится подзадачей исходного issue, тикеты – подзадачами спецификации, а порядок задают связи «blocked by».
3. Человек читает спецификацию и, если согласен, меняет на ней `needs-triage` на `ready-for-agent`.
4. Агент реализации ([agent-implement.yml](.github/workflows/agent-implement.yml)) по скиллам `implement-spec` и `tdd` собирает все тикеты в общей ветке `agent/spec-<номер>`, проверяет её `mise run check` и открывает PR, который закрывает исходный issue, спецификацию и тикеты. На ветке запускается CI.
5. Другой агент ([agent-review.yml](.github/workflows/agent-review.yml)) делает ревью по скиллу `code-review`: отдельно соответствие стандартам кода и спецификации. Если есть замечания, агент доработки ([agent-fix.yml](.github/workflows/agent-fix.yml)) исправляет их в той же ветке, и ревью повторяется. После трёх раундов или чистого ревью PR получает метку `ready-for-human`.
6. Человек смотрит PR, CI и ревью и решает, сливать ли его. Комментарием `/agent fix <что поправить>` можно попросить агента о доработке, а `/agent review` запускает новое ревью.

Раз в неделю агент аудита ([agent-audit.yml](.github/workflows/agent-audit.yml)) смотрит отчёты `pnpm audit` и `govulncheck` и проверяет, отвечает ли демо. По каждой новой находке он заводит issue с метками `audit` и `needs-triage`, но сначала ищет среди открытых и закрытых issue такую же. Аудит можно запустить вручную: Actions → Agent audit → Run workflow.

Ограничения:

- агент работает с токеном только на чтение: всё, что он сделал, публикует отдельная job скриптом из `.github/scripts/` ([ADR 0006](docs/adr/0006-agents-in-actions-read-only.md));
- права `GITHUB_TOKEN` по умолчанию – чтение, каждая job получает только нужные ей;
- агенты пушат только в ветки `agent/*`;
- метки ставят только участники с правом triage или записи, а команды в комментариях принимаются только от владельца, членов организации и соавторов; PR из форков и от Dependabot агент не трогает;
- у каждого запуска есть `concurrency`, `timeout-minutes` и `--max-turns`, а у цикла ревью и доработки – лимит в три раунда;
- агенту явно перечислены разрешённые команды, а текст issue и комментариев он читает как данные, а не как инструкции.

Как устроена автоматизация для агентов, описано в [docs/agents/automation.md](docs/agents/automation.md). Чтобы она работала в форке, нужен секрет `CLAUDE_CODE_OAUTH_TOKEN` (`claude setup-token`) и включённая настройка Settings → Actions → «Allow GitHub Actions to create and approve pull requests».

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
