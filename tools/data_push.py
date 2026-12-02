# このPCのセーブ等（tools/*.json）を、非公開のデータ用リポジトリに送る（サーバーを別のPCへ引っ越すとき用）
# 送ったあと、新しいPCのサーバーは起動時にそこから読み込む。
#   使い方: python tools/data_push.py <owner/データ用リポジトリ>
# ※ 必ずこのPCのサーバーを止めてから使う（動いたままだとセーブが二重になる）
import base64, json, os, shutil, subprocess, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ['saves.json', 'profiles.json', 'highscores.json', 'weekly.json', 'feedback.jsonl']
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from set_server_url import gh_path  # noqa: E402


def main():
    if len(sys.argv) < 2:
        print(__doc__ or '使い方: python tools/data_push.py owner/repo'); return 1
    rp = sys.argv[1]
    tok = subprocess.run([gh_path(), 'auth', 'token'], capture_output=True, text=True).stdout.strip()
    if not tok:
        print('GitHub にログインしていません（gh auth login）'); return 1

    def req(method, path, body=None):
        r = urllib.request.Request('https://api.github.com/repos/' + rp + path, method=method,
                                   data=json.dumps(body).encode() if body is not None else None)
        r.add_header('Authorization', 'Bearer ' + tok)
        r.add_header('Accept', 'application/vnd.github+json')
        r.add_header('User-Agent', 'game-server')
        try:
            with urllib.request.urlopen(r, timeout=30) as res:
                return res.status, json.loads(res.read() or b'null')
        except urllib.error.HTTPError as e:
            return e.code, None

    ok = True
    for name in FILES:
        path = os.path.join(ROOT, 'tools', name)
        if not os.path.exists(path):
            continue
        with open(path, 'rb') as f:
            data = f.read()
        code, j = req('GET', '/contents/' + name)
        body = {'message': 'move ' + name, 'content': base64.b64encode(data).decode()}
        if code == 200 and j:
            body['sha'] = j['sha']
        code, _ = req('PUT', '/contents/' + name, body)
        print(('  ✔ ' if code in (200, 201) else '  ✖ ') + name + f'（{len(data)} バイト）')
        ok = ok and code in (200, 201)
    print('送りました' if ok else '⚠️ 送れなかったファイルがあります')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
