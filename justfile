set shell  := ["bash", "-c"]

version    := `grep VERSION lib/makeabox.rb | awk '{ printf("%s", $3) }' | tr -d "'"`
rbenv_init := 'eval "$(rbenv init - bash 2>/dev/null || true)"'
rbenv      := rbenv_init + ' && bundle exec'
rbenv_exec := rbenv_init + ' && rbenv exec'
repo       := 'git@github.com:kigster/makeabox.git'
app_name   := 'MakeaBox.io'

[no-exit-message]
recipes:
    just --choose

# Deploy to productino
deploy:
    cap production deploy

# Lint Ruby
lint:
    {{ rbenv }} rubocop

# Autocorrect Ruby (pass -A for unsafe corrections) and format Markdown
format *args: format-markdown
    {{ rbenv }} rubocop -a {{ args }}

# Format every Markdown file
format-markdown:
    fd .md -X mdformat --wrap no

# Run all the tests; a full run enforces 100% line and branch coverage
test *args:
    {{ rbenv }} rspec {{ args }}

# Run all tests with --documentation
test-docs *args:
    {{ rbenv }} rspec --format documentation {{ args }}

# Run tests and measure coverage even for a partial run
test-coverage *args:
    export COVERAGE=true; {{ rbenv }} rspec {{ args }}

ci: lint test-coverage

alias check-all := ci

# Remove .DS_Store files and tmp/
clean:
    fd --hidden --no-ignore --type file --glob .DS_Store --exec rm -v
    rm -rf tmp coverage

# Run all lefthook pre-commit hooks against every file
lefthook:
    lefthook run pre-commit --all-files

# Print current app version
version:
    @echo "{{ version }}"

# Remove every generated file
clobber:
    {{ rbenv }} rake clobber

# Generate YARD documentation
doc:
    {{ rbenv }} rake doc

# Builds the app for distribution
build:
    {{ rbenv }} rake build

# Write CHANGELOG.md from the GitHub releases
changelog:
    #!/usr/bin/env bash
    set -euo pipefail
    {{ rbenv_init }}
    hash -r
    if ! command -v github_changelog_generator >/dev/null 2>&1; then
      {{ rbenv }} app install github_changelog_generator -N >/dev/null
    fi
    if [[ -z ${CHANGELOG_GITHUB_TOKEN:-} ]]; then
      echo "ERROR: CHANGELOG_GITHUB_TOKEN is not set" >&2
      exit 1
    fi
    {{ rbenv_exec }} github_changelog_generator -u kigster -p laser-cutter -t "$CHANGELOG_GITHUB_TOKEN"

# Tag v{{ version }} and publish the GitHub release
release:
    git fetch --tags
    git tag -f "v{{ version }}"
    git push -f --tags
    gh release delete -y "v{{ version }}" --repo {{ repo }} 2>/dev/null || true
    gh release create "v{{ version }}" --generate-notes --repo {{ repo }}
