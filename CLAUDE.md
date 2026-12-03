# makeabox: notes for agents

## Worktrees and locks

- Create your own worktree without asking: `git worktree add -b <branch> .claude/worktrees/<name> origin/main`, then enter it by path and seed it with `~/.agents/bin/setup-worktree`. `.claude/` is git-ignored.
- Name the branch with `~/.agents/bin/create-branch-name <up to 4 words>`.
- Before writing, claim each file with `alock acquire <path> "<why>" -u "$REDIS_URL"`, one path per call (`acquire` takes a single scope). Release them with `alock release-all -u "$REDIS_URL"` when the PR is open.
- Keep unrelated work in separate PRs: a fix to an existing feature merges on its own, before the next feature.

## Checks

There is no justfile. CI (`.github/workflows/rubyonrails.yml`) runs:

```bash
bundle exec rspec
bundle exec rubocop
bundle exec puma -p 3055 -e development -w 0 -t 1:4 config.ru &   # then:
npx cypress run
```

- Ruby comes from rbenv: prefix commands with `eval "$(rbenv init -)" &&`.
- Port 3055 is usually the human's server from the main checkout. Run a worktree's app on another port and point Cypress at it with `CYPRESS_BASE_URL=http://127.0.0.1:3056`.
- Cypress freezes CSS animations when it takes a screenshot, so an animated SVG stroke shows in its undrawn state there. Check animations in a real browser.
