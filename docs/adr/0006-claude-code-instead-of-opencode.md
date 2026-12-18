# Агент в GitHub Actions – Claude Code, а не OpenCode

Курс строит автоматизацию на OpenCode CLI с ключом из пространства Hexlet Students. Здесь вместо него работает Claude Code CLI с OAuth-токеном подписки Claude в секрете `CLAUDE_CODE_OAUTH_TOKEN`. Сценарии те же, что в курсе: агент вызывается командой в комментарии, ставится на раннере закреплённой версией и запускается в обычном шаге командой `claude -p`. Пишет он в issue через `GITHUB_TOKEN`, а ветки и PR отправляет fine-grained токеном `AGENT_GITHUB_TOKEN`.

Причины выбора: локально проект с первого дня ведётся в Claude Code, `CLAUDE.md` и скиллы в `.claude/skills` он читает без дополнительной установки, а для `implement-spec` и ревью хотелось модель сильнее той, что стоит в примере курса.

Чем настройки отличаются от OpenCode:

| OpenCode в курсе | Claude Code здесь |
| --- | --- |
| `npm install --global @opencode/cli@2.5.1` | `npm install --global @anthropic-ai/claude-code@2.1.345` |
| `opencode run --standalone --auto --archived` | `claude -p --permission-mode dontAsk` с явным `--allowedTools` |
| скиллы ставятся `npx skills add` в `~/.agents/skills` | скиллы лежат в репозитории (`.agents/skills`, ссылка `.claude/skills`) и приходят с checkout |
| правило `question: deny` в `OPENCODE_CONFIG_CONTENT` | `--disallowedTools AskUserQuestion` |
| правило `external_directory: deny` в `opencode.json` | режим `dontAsk` отклоняет всё, что не разрешено, а файловые инструменты разрешены только для `./**` и временного каталога для текстов публикаций |
| секрет `OPENCODE_API_KEY` | секрет `CLAUDE_CODE_OAUTH_TOKEN` (`claude setup-token`) |
| команды `/oc` и `/opencode` | команда `/claude` |

Ограничение по путям, как и `external_directory` в OpenCode, касается только файловых инструментов. Оболочка агента может читать файлы раннера, поэтому изоляцией она не служит; её сдерживают список разрешённых команд и права токенов.

## Рассмотренные варианты

- OpenCode по примеру курса. Отклонено по причинам выше. Перейти на него можно заменой шагов установки и запуска в воркфлоу: промпт, события и токены остаются прежними.
- `anthropics/claude-code-action`. Отклонено: action добавляет свою логику (проверку прав, комментарии о ходе работы, собственное приложение GitHub), а курс ждёт CLI, который ставится и запускается обычным шагом.
