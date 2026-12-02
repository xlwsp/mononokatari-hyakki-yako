# GitHub の server.json に、今のサーバーのURLを書き込む（Windows でも Mac でも動く版）
#   使い方: python tools/set_server_url.py wss://xxxx.trycloudflare.com/ws   （空 "" にすると「止まっている」）
import base64, datetime, json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def gh_path():
    for p in (os.path.join(ROOT, 'tools', 'bin', 'gh'), os.path.join(ROOT, 'tools', 'bin', 'gh.exe')):
        if os.path.exists(p):
            return p
    return shutil.which('gh') or r'C:\Program Files\GitHub CLI\gh.exe'


def repo():
    try:
        with open(os.path.join(ROOT, 'tools', 'github.conf'), encoding='utf-8') as f:
            for line in f:
                if line.startswith('REPO='):
                    return line.split('=', 1)[1].strip().strip('"')
    except OSError:
        pass
    return ''


def api(gh, *args):
    r = subprocess.run([gh, 'api', *args], capture_output=True, text=True, encoding='utf-8')
    return r.returncode, r.stdout.strip()


def main():
    ws = sys.argv[1] if len(sys.argv) > 1 else ''
    gh, rp = gh_path(), repo()
    if not rp or not os.path.exists(gh):
        print('github.conf か gh が見つかりません'); return 1
    body = json.dumps({'ws': ws, 'updated': datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}, ensure_ascii=False)
    content = base64.b64encode(body.encode()).decode()
    br = 'server'  # ページ（main）を作り直さなくていいよう、server ブランチに置く
    if api(gh, f'repos/{rp}/git/ref/heads/{br}')[0] != 0:
        code, sha = api(gh, f'repos/{rp}/git/ref/heads/main', '--jq', '.object.sha')
        api(gh, '-X', 'POST', f'repos/{rp}/git/refs', '-f', f'ref=refs/heads/{br}', '-f', f'sha={sha}')
    code, sha = api(gh, f'repos/{rp}/contents/server.json?ref={br}', '--jq', '.sha')
    args = ['-X', 'PUT', f'repos/{rp}/contents/server.json', '-f', 'message=サーバーのURLを更新', '-f', f'content={content}', '-f', f'branch={br}']
    if code == 0 and sha:
        args += ['-f', f'sha={sha}']
    if api(gh, *args)[0] == 0:
        print('GitHub にサーバーのURLを書き込みました'); return 0
    print('書き込みに失敗しました'); return 1


if __name__ == '__main__':
    sys.exit(main())
