import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def release_version(current, runs):
    zone = timezone(timedelta(hours=8))
    day = datetime.fromisoformat(current['created_at'].replace('Z', '+00:00')).astimezone(zone).date()
    eligible = {run['id'] for run in runs
                if run['event'] in ('push', 'workflow_dispatch')
                and run['head_branch'] == 'main'
                and run['id'] <= current['id']
                and datetime.fromisoformat(run['created_at'].replace('Z', '+00:00')).astimezone(zone).date() == day}
    if current['id'] not in eligible:
        raise ValueError('Current release run is missing from workflow history')
    return f'{day:%Y%m%d}.{len(eligible)}'


def main():
    def api(path, params=None):
        url = f"{os.environ['GITHUB_API_URL']}/repos/{os.environ['GITHUB_REPOSITORY']}/{path}"
        if params:
            url += '?' + urlencode(params)
        request = Request(url, headers={'Authorization': f"Bearer {os.environ['GITHUB_TOKEN']}",
                                        'Accept': 'application/vnd.github+json'})
        with urlopen(request, timeout=30) as response:
            return json.load(response)

    current = api(f"actions/runs/{os.environ['GITHUB_RUN_ID']}")
    zone = timezone(timedelta(hours=8))
    day = datetime.fromisoformat(current['created_at'].replace('Z', '+00:00')).astimezone(zone).date()
    start = datetime.combine(day, datetime.min.time(), zone).astimezone(timezone.utc)
    end = start + timedelta(days=1, seconds=-1)
    runs = []
    for page in range(1, 11):
        result = api(f"actions/workflows/{current['workflow_id']}/runs",
                     {'created': f'{start:%Y-%m-%dT%H:%M:%SZ}..{end:%Y-%m-%dT%H:%M:%SZ}',
                      'branch': 'main', 'per_page': 100, 'page': page})
        if result['total_count'] > 1000:
            raise ValueError('Daily workflow history exceeds the GitHub API limit')
        runs.extend(result['workflow_runs'])
        if len(runs) >= result['total_count']:
            break
    version = release_version(current, runs)
    Path('backend/src/main/resources/release.properties').write_text(
        f"version={version}\ncommit={os.environ['GITHUB_SHA']}\n")
    with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
        output.write(f'version={version}\n')


if __name__ == '__main__':
    main()
