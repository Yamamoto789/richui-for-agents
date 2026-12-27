#!/usr/bin/env bash
# No credentials in arguments. GH_TOKEN is scoped by the calling job.
set -euo pipefail
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
metadata=$(gh release view "$TAG" --json tagName,targetCommitish,isDraft,assets)
jq -e --arg tag "$TAG" --arg sha "$GITHUB_SHA" --arg state "$1" '
  .tagName == $tag and .targetCommitish == $sha and
  ($state == "either" or ($state == "draft" and .isDraft) or ($state == "public" and (.isDraft|not))) and
  (.assets | length > 0) and all(.assets[]; .state == "uploaded" and
    (.name | test("^[A-Za-z0-9][A-Za-z0-9._-]*$")) and (.digest | test("^sha256:[0-9a-f]{64}$")))
' <<< "$metadata"
mkdir downloaded
gh release download "$TAG" --dir downloaded
jq -r '.assets[] | (.digest | ltrimstr("sha256:")) + "  " + .name' <<< "$metadata" |
  (cd downloaded && sha256sum --strict -c -)
node integrations/release-assets.mjs downloaded
