#!/usr/bin/env bash
# Recovery may run on a newer tested workflow commit. Require the same public
# tag, its original target, the tagged demo assets and the exact public npm bytes.
set -euo pipefail
test "$(gh api "repos/$GH_REPO/releases/latest" --jq .tag_name)" = "$TAG"
published=$(gh api "repos/$GH_REPO/commits/$TAG" --jq .sha)
[[ "$published" =~ ^[a-f0-9]{40}$ ]]
# Only public recovery can cross a demo-only change. Require the tag in main history.
git merge-base --is-ancestor "$published" "$GITHUB_SHA"
export RICHUI_PUBLIC_SHA="$published"
GITHUB_SHA="$published" bash integrations/fetch-release.sh public
node integrations/release-assets.mjs downloaded npm
