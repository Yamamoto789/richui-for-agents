#!/usr/bin/env bash
# The public release job owns version changes. A tested push can refresh only
# the two rebuilt demo files for the current public tag.
set -euo pipefail
[[ "$BEFORE" =~ ^[a-f0-9]{40}$ && "$GITHUB_SHA" =~ ^[a-f0-9]{40}$ ]]
if [[ "$BEFORE" =~ ^0+$ ]]; then exit 0; fi
if git diff --quiet "$BEFORE" "$GITHUB_SHA" -- agent.html viewer.html; then
  exit 0
else
  status=$?
  if (( status != 1 )); then exit "$status"; fi
fi
tag="v$(jq -r .version package.json)"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
main=$(gh api "repos/$GITHUB_REPOSITORY/commits/main" --jq .sha)
latest=$(gh api "repos/$GITHUB_REPOSITORY/releases/latest" --jq .tag_name)
if [[ "$main" == "$GITHUB_SHA" && "$latest" == "$tag" ]]; then
  echo "tag=$tag" >> "$GITHUB_OUTPUT"
fi
