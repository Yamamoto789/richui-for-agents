#!/usr/bin/env bash
# Recovery may run on a newer tested workflow commit. Require the same public
# tag, its original target, the checkout assets and the exact public npm bytes.
set -euo pipefail
test "$(gh api "repos/$GH_REPO/releases/latest" --jq .tag_name)" = "$TAG"
published=$(gh api "repos/$GH_REPO/commits/$TAG" --jq .sha)
[[ "$published" =~ ^[a-f0-9]{40}$ ]]
GITHUB_SHA="$published" bash integrations/fetch-release.sh public
node integrations/release-assets.mjs downloaded npm
