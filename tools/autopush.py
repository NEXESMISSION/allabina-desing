"""Save the site to GitHub by itself once every Claude session on this project has finished.

Run by the hooks in .claude/settings.json:
  --busy   UserPromptSubmit / PostToolUse: this session is working
  --idle   Stop: this session finished its turn; if no session is still working, start a push in the background
  --gone   SessionEnd: this session closed
By hand:
  python tools/autopush.py --now     commit and push right away (does not wait for the other sessions)
  python tools/autopush.py --status  who is working, and how the last push went

The key comes from the ALLABINA_GITHUB_TOKEN user environment variable. It is handed to git for one
command only and is never written into a file or into the git config.
"""
import json
import os
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / 'tools' / '.autopush-state.json'
LOCK = ROOT / 'tools' / '.autopush.lock'
LOG = ROOT / 'tools' / '.autopush.log'
REMOTE, BRANCH = 'origin', 'main'
TOKEN_VAR = 'ALLABINA_GITHUB_TOKEN'
STALE_BUSY = 3 * 3600   # a session "working" for 3 h without a sign of life has crashed or been closed
QUIET = 45              # seconds without any file change before saving
MAX_WAIT = 15 * 60      # give up waiting for quiet after this; the next finished turn tries again
SKIP_DIRS = {'.git', 'node_modules', '__pycache__'}
LOCAL_FILES = {'.autopush-state.json', '.autopush-state.tmp', '.autopush-state.wlock', '.autopush.lock',
               '.autopush.log', '.hook-seen.json'}


# --------------------------------------------------------------------------- small helpers

def log(msg):
    with open(LOG, 'a', encoding='utf-8') as fh:
        fh.write(f'{datetime.now():%Y-%m-%d %H:%M:%S}  {msg}\n')
    try:  # keep the log short
        lines = LOG.read_text(encoding='utf-8').splitlines()
        if len(lines) > 400:
            LOG.write_text('\n'.join(lines[-200:]) + '\n', encoding='utf-8')
    except OSError:
        pass


def load_state():
    try:
        return json.loads(STATE.read_text(encoding='utf-8'))
    except Exception:
        return {'sessions': {}}


def save_state(st):
    tmp = STATE.with_suffix('.tmp')
    tmp.write_text(json.dumps(st, indent=1), encoding='utf-8')
    os.replace(tmp, STATE)


def update_state(fn, tries=20):
    """Read-change-write the state under a short lock: several sessions run hooks at the same time."""
    lk = STATE.with_suffix('.wlock')
    for _ in range(tries):
        try:
            fd = os.open(lk, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except FileExistsError:
            try:
                if time.time() - lk.stat().st_mtime > 10:
                    lk.unlink()
            except OSError:
                pass
            time.sleep(0.05)
            continue
        try:
            st = load_state()
            fn(st)
            save_state(st)
            return st
        finally:
            os.close(fd)
            try:
                lk.unlink()
            except OSError:
                pass
    st = load_state()  # could not get the lock: carry on without writing
    fn(st)
    return st


def working(st, now=None):
    now = now or time.time()
    return {sid: s for sid, s in st.get('sessions', {}).items()
            if s.get('busy') and now - s.get('t', 0) < STALE_BUSY}


def token():
    # the saved user variable first: a session started before the key was changed still carries the old
    # key in its own environment
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
            t = str(winreg.QueryValueEx(k, TOKEN_VAR)[0]).strip()
            if t:
                return t
    except Exception:
        pass
    return (os.environ.get(TOKEN_VAR) or '').strip()


def git(*args, auth=False, timeout=180):
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never')
    pre = []
    if auth:
        env[TOKEN_VAR] = token()
        # one-off credential helper that reads the key from the environment of this command only
        pre = ['-c', 'credential.helper=',
               '-c', 'credential.helper=!f() { echo username=x-access-token; echo "password=$' + TOKEN_VAR + '"; }; f']
    r = subprocess.run(['git', *pre, *args], cwd=ROOT, env=env, capture_output=True, text=True,
                       encoding='utf-8', errors='replace', timeout=timeout,
                       creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return r.returncode, (r.stdout + r.stderr).strip()


def last_change():
    """Time of the newest change to any file of the site (local state files excluded)."""
    newest = 0.0
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        for f in fns:
            if f in LOCAL_FILES:
                continue
            try:
                newest = max(newest, os.path.getmtime(os.path.join(dp, f)))
            except OSError:
                pass
    return newest


# --------------------------------------------------------------------------- saving

def commit_and_push(reason):
    code, out = git('add', '-A')
    if code:
        return False, f'git add failed: {out[-300:]}'
    code, out = git('diff', '--cached', '--name-only')
    files = [f for f in out.splitlines() if f.strip()]
    if files:
        shown = ', '.join(files[:6]) + (f' (+{len(files) - 6} more)' if len(files) > 6 else '')
        msg = (f'Auto-save: {len(files)} file{"s" if len(files) > 1 else ""} changed\n\n{shown}\n\n'
               f'Saved by tools/autopush.py ({reason}).\n\n'
               'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>')
        code, out = git('commit', '-q', '-m', msg)
        if code:
            return False, f'git commit failed: {out[-300:]}'
    code, _ = git('rev-parse', '--verify', '-q', 'HEAD')
    if code:
        return True, 'nothing to save yet'
    code, out = git('rev-list', '--count', f'{REMOTE}/{BRANCH}..HEAD')
    if code == 0 and out.strip() == '0':  # GitHub already has every commit
        return True, 'nothing new to save'
    if not token():
        return False, f'no GitHub key: the {TOKEN_VAR} user variable is missing'
    code, out = git('push', '-u', REMOTE, BRANCH, auth=True)
    if code:
        return False, f'git push failed: {out[-400:]}'
    return True, f'pushed {len(files)} changed file(s)' if files else 'pushed earlier commits'


def record(ok, what):
    """Remember the last real save (or failure) for the in-app notices; a check that found nothing new
    must not hide the save before it."""
    if ok and what.startswith('nothing'):
        return
    update_state(lambda st: st.update(last={'ok': ok, 'what': what, 't': time.time(), 'seen': False}))


def push_when_quiet():
    """Background job: wait until nobody works and no file changed for a while, then save."""
    try:
        fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
    except FileExistsError:
        try:  # another save job is already waiting; take over only if it died
            if time.time() - LOCK.stat().st_mtime < MAX_WAIT + 300:
                return 0
            LOCK.unlink()
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        except OSError:
            return 0
    os.write(fd, str(os.getpid()).encode())
    os.close(fd)
    try:
        start = time.time()
        while True:
            if working(load_state()):
                log('waiting stopped: a session started working again (its next finished turn will save)')
                return 0
            quiet_for = time.time() - last_change()
            if quiet_for >= QUIET:
                break
            if time.time() - start > MAX_WAIT:
                log('gave up: files kept changing for 15 minutes')
                return 0
            time.sleep(min(10, QUIET - quiet_for + 1))
        ok, what = commit_and_push('all sessions finished')
        log(('OK   ' if ok else 'FAIL ') + what)
        record(ok, what)
        return 0
    finally:
        try:
            LOCK.unlink()
        except OSError:
            pass


def start_background_save():
    flags = 0
    for name in ('DETACHED_PROCESS', 'CREATE_NEW_PROCESS_GROUP', 'CREATE_NO_WINDOW'):
        flags |= getattr(subprocess, name, 0)
    subprocess.Popen([sys.executable, str(Path(__file__).resolve()), '--push-when-quiet'], cwd=ROOT,
                     stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                     creationflags=flags, close_fds=True)


# --------------------------------------------------------------------------- hook entry points

def hook_event():
    try:
        return json.loads(sys.stdin.buffer.read().decode('utf-8', errors='replace') or '{}')
    except Exception:
        return {}


def mark(sid, busy):
    now = time.time()

    def fn(st):
        ss = st.setdefault('sessions', {})
        if busy is None:
            ss.pop(sid, None)
        else:  # keep what else is stored for the session (e.g. which save it was already told about)
            ss.setdefault(sid, {}).update(busy=busy, t=now)
        for k in [k for k, v in ss.items() if now - v.get('t', 0) > 7 * 86400]:
            del ss[k]
    return update_state(fn)


def on_idle(ev):
    st = mark(ev.get('session_id') or '-', False)
    out = {}
    last = st.get('last') or {}
    if last and not last.get('ok') and not last.get('seen'):
        # tell the person once, in the app, that saving to GitHub failed
        out['systemMessage'] = f'Auto-save to GitHub failed: {last.get("what", "")[:300]} (details: tools/.autopush.log)'
        update_state(lambda s: s.get('last', {}).update(seen=True))
    if not working(st):
        start_background_save()
    if out:
        print(json.dumps(out))
    return 0


def status():
    st = load_state()
    now = time.time()
    for sid, s in st.get('sessions', {}).items():
        state = 'working' if sid in working(st, now) else 'finished'
        print(f'{sid[:8]}  {state:8}  {int((now - s.get("t", now)) / 60)} min ago')
    last = st.get('last')
    if last:
        print(f'last save: {"OK" if last.get("ok") else "FAILED"} {int((now - last["t"]) / 60)} min ago: {last["what"]}')
    print('key found' if token() else f'NO KEY: set the {TOKEN_VAR} user variable')


def tell_last_save(sid):
    """On the person's next message, say once per session that the site was saved to GitHub."""
    told = {}

    def fn(st):
        last, s = st.get('last') or {}, st.get('sessions', {}).get(sid)
        if last.get('ok') and s is not None and last.get('t', 0) > s.get('told', 0) \
                and not last.get('what', '').startswith('nothing'):
            told['msg'] = (f'Saved to GitHub at {datetime.fromtimestamp(last["t"]):%H:%M}: {last["what"]} '
                           '(github.com/NEXESMISSION/allabina-desing/commits/main)')
            s['told'] = last['t']
    update_state(fn)
    if told:
        print(json.dumps({'systemMessage': told['msg']}))


def main(argv):
    if '--busy' in argv:
        ev = hook_event()
        sid = ev.get('session_id') or '-'
        mark(sid, True)
        if ev.get('hook_event_name') == 'UserPromptSubmit':
            tell_last_save(sid)
    elif '--idle' in argv:
        return on_idle(hook_event())
    elif '--gone' in argv:
        st = mark(hook_event().get('session_id') or '-', None)
        if not working(st):
            start_background_save()
    elif '--push-when-quiet' in argv:
        return push_when_quiet()
    elif '--now' in argv:
        ok, what = commit_and_push('saved by hand')
        log(('OK   ' if ok else 'FAIL ') + what)
        record(ok, what)
        print(what)
        return 0 if ok else 1
    else:
        status()
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
