#!/usr/bin/env bash
# Stop hook: runs lint, typecheck and unit tests before Claude finishes a turn.
#
# - Skips everything when no source file differs from HEAD.
# - Skips when the source files are unchanged since the last check this session.
# - On failure, blocks the stop and sends the failing output to Claude.
# - Gives up (lets Claude stop and warns you) after MAX_ATTEMPTS blocked stops
#   in a row, so a check Claude cannot fix never loops.
#
# Input: the Stop hook JSON on stdin. Output: Stop hook JSON on stdout.
set -uo pipefail

# --- Configuration ------------------------------------------------------------
MAX_ATTEMPTS="${QUALITY_HOOK_MAX_ATTEMPTS:-3}"
SOURCE_PATHS=(
  src e2e
  package.json package-lock.json tsconfig.json
  eslint.config.mjs vitest.config.mts next.config.ts playwright.config.ts
)
CHECKS=(
  "lint|npm run --silent lint"
  "typecheck|npm run --silent typecheck"
  "unit tests|npm test --silent"
)
OUTPUT_LINES=40 # tail of each failing check's output sent to Claude

# --- Read the hook input ------------------------------------------------------
input="$(cat)"
session_id="$(jq -r '.session_id // "unknown"' <<<"$input")"
stop_hook_active="$(jq -r '.stop_hook_active // false' <<<"$input")"

cd "${CLAUDE_PROJECT_DIR:-$PWD}" || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

# --- Skip when no source code changed -----------------------------------------
if [[ -z "$(git status --porcelain -- "${SOURCE_PATHS[@]}" 2>/dev/null)" ]]; then
  exit 0
fi

# Fingerprint of the current source changes (tracked diff + untracked files).
fingerprint="$(
  {
    git diff HEAD --no-ext-diff --binary -- "${SOURCE_PATHS[@]}" 2>/dev/null
    git ls-files -z --others --exclude-standard -- "${SOURCE_PATHS[@]}" |
      xargs -0 shasum 2>/dev/null
  } | shasum | cut -d' ' -f1
)"

# Per-session state outside the repo: "<last checked fingerprint> <attempts>".
state_dir="${TMPDIR:-/tmp}/claude-quality-hook"
mkdir -p "$state_dir"
state_file="$state_dir/${session_id//[^A-Za-z0-9_-]/_}"
last_fingerprint="" attempts=0
[[ -f "$state_file" ]] && read -r last_fingerprint attempts <"$state_file"

# A normal stop (not a retry caused by this hook) starts a fresh attempt count.
[[ "$stop_hook_active" == "true" ]] || attempts=0

# Already checked exactly this code: nothing new to verify.
if [[ "$fingerprint" == "$last_fingerprint" ]]; then
  exit 0
fi

# --- Run the checks -----------------------------------------------------------
export NO_COLOR=1 FORCE_COLOR=0
failures=""
failed_names=()
for check in "${CHECKS[@]}"; do
  name="${check%%|*}"
  cmd="${check#*|}"
  if ! output="$(bash -c "$cmd" 2>&1)"; then
    failed_names+=("$name")
    failures+="### ${name} failed (\`${cmd}\`)"$'\n'
    failures+="$(tail -n "$OUTPUT_LINES" <<<"$output")"$'\n\n'
  fi
done

if [[ ${#failed_names[@]} -eq 0 ]]; then
  echo "$fingerprint 0" >"$state_file"
  jq -n '{systemMessage: "Stop hook: lint, typecheck and unit tests passed."}'
  exit 0
fi

attempts=$((attempts + 1))
echo "$fingerprint $attempts" >"$state_file"
summary="$(IFS=,; echo "${failed_names[*]}" | sed 's/,/, /g')"

if ((attempts > MAX_ATTEMPTS)); then
  # Loop guard: stop blocking and hand the problem to the user.
  jq -n --arg msg "Stop hook: ${summary} still failing after ${MAX_ATTEMPTS} fix attempts. Not blocking again; please review." \
    '{systemMessage: $msg}'
  exit 0
fi

reason="Quality checks failed (attempt ${attempts} of ${MAX_ATTEMPTS}): ${summary}.
Fix the problems below, then finish your turn. If a failure is unrelated to your change or cannot be fixed, explain why to the user instead of retrying.

${failures}"

jq -n --arg reason "$reason" '{decision: "block", reason: $reason}'
exit 0
