#!/usr/bin/env bash
# Pull the review out of a Claude Code execution file and write it to $2, starting at the VERDICT line.
# The agent's final message is the review, but a run ended with a one-line status sentence instead of the
# review (2026-12-05, PR 27). So when the final message has no VERDICT line, take the last assistant message
# that has one. Prints ok=true or ok=false on stdout; never fails the step, the check step decides.
set -uo pipefail
exec_file="${1:-}"; out="${2:?output path}"
: > "$out"
if [[ -n "$exec_file" && -s "$exec_file" ]]; then
  jq -r '
    def texts: [.[] | select(.type == "assistant") | .message.content[]? | select(.type == "text") | .text];
    ([.[] | select(.type == "result")] | last | .result // "") as $final
    | if ($final | test("(^|\n)VERDICT:")) then $final
      else (texts | map(select(test("(^|\n)VERDICT:"))) | last // "") end
  ' "$exec_file" 2>/dev/null | sed -n '/^VERDICT:/,$p' > "$out" || true
fi
if [[ -s "$out" ]] && head -n 1 "$out" | grep -Eq '^VERDICT: (pass|needs-changes|do-not-merge)$'; then
  echo "ok=true"
else
  echo "ok=false"
fi
