#!/usr/bin/env bash
set -euo pipefail
[[ $(id -u) -eq 0 ]]
source_dir=$(cd -- "$(dirname -- "$0")" && pwd)
bash -n "$source_dir/deploy-todo101-app"
test -x /usr/local/sbin/deploy-todo101
test -f /usr/local/sbin/todo101-deploy-entry
mkdir -p /opt/todo101/backups
backup="/opt/todo101/backups/deploy-entry-$(date +%Y%m%d-%H%M%S)-$$"
cp -a /usr/local/sbin/todo101-deploy-entry "$backup"
install -o root -g root -m 700 "$source_dir/deploy-todo101-app" /usr/local/sbin/deploy-todo101-app
python3 - <<'PY'
from pathlib import Path
path = Path('/usr/local/sbin/todo101-deploy-entry')
content = path.read_text()
old = 'exec /usr/local/sbin/deploy-todo101 "$request"'
new = 'exec /usr/local/sbin/deploy-todo101-app "$request"'
if content.count(old) == 1:
    updated = content.replace(old, new)
elif content.count(new) == 1:
    updated = content
else:
    raise SystemExit('Unknown SSH entry configuration; no entry changes made')
temporary = path.with_suffix('.next')
temporary.write_text(updated)
temporary.chmod(0o755)
temporary.replace(path)
PY
bash -n /usr/local/sbin/todo101-deploy-entry
printf 'check\n' | sudo -u todo101-deploy sudo -n /usr/local/sbin/todo101-deploy-entry
echo "整站部署入口已安装；应用未更新。旧入口备份：$backup"
