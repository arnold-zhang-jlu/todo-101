#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${DEPLOY_HOST:?Missing DEPLOY_HOST}"
: "${DEPLOY_USER:?Missing DEPLOY_USER}"
: "${DEPLOY_SSH_KEY:?Missing DEPLOY_SSH_KEY}"
: "${DEPLOY_KNOWN_HOSTS:?Missing DEPLOY_KNOWN_HOSTS}"
: "${RELEASE_IMAGE:?Missing RELEASE_IMAGE}"
: "${GITHUB_SHA:?Missing GITHUB_SHA}"
[[ "$DEPLOY_HOST" == '47.97.229.215' ]]
[[ "$DEPLOY_USER" == 'todo101-deploy' ]]
[[ "$GITHUB_SHA" =~ ^[a-f0-9]{40}$ ]]
repo='crpi-xwzjirp861qnxqp4.cn-hangzhou.personal.cr.aliyuncs.com/arnold-demo/todo101-backend'
prefix="$repo@sha256:"
digest="${RELEASE_IMAGE#"$prefix"}"
[[ "$RELEASE_IMAGE" == "$prefix$digest" && "$digest" =~ ^[a-f0-9]{64}$ ]]

credentials=$(mktemp -d)
trap 'rm -rf -- "$credentials"' EXIT
printf '%s\n' "$DEPLOY_SSH_KEY" > "$credentials/key"
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > "$credentials/known_hosts"
chmod 600 "$credentials/key" "$credentials/known_hosts"
unset DEPLOY_SSH_KEY DEPLOY_KNOWN_HOSTS

printf '%s\n' "$RELEASE_IMAGE" |
  timeout 480 ssh -T -F /dev/null -i "$credentials/key" \
    -o IdentitiesOnly=yes -o BatchMode=yes \
    -o StrictHostKeyChecking=yes \
    -o UserKnownHostsFile="$credentials/known_hosts" \
    -o HostKeyAlgorithms=ssh-ed25519 \
    -o ConnectTimeout=15 -o ServerAliveInterval=15 \
    -o ServerAliveCountMax=3 \
    "$DEPLOY_USER@$DEPLOY_HOST"

curl --fail --silent --show-error --connect-timeout 10 --max-time 30 \
  "https://$DEPLOY_HOST/api/version" > "$credentials/version.json"
python3 - "$credentials/version.json" "$GITHUB_SHA" <<'PY'
import json
import re
import sys
with open(sys.argv[1]) as source:
    release = json.load(source)
if release.get('commit') != sys.argv[2]:
    raise SystemExit('Public endpoint is not serving the expected commit')
if not re.fullmatch(r'[0-9]{8}\.[1-9][0-9]*', release.get('version', '')):
    raise SystemExit('Public endpoint returned an invalid release version')
print('公网版本核验通过：' + release['version'])
PY
printf 'Backend deployment verified: %s\n' "$GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
