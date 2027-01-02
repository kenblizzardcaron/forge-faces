#!/usr/bin/env python3
"""Sends a Forge face to an Ollee Watch through the Ollee Watch app on an Android phone (adb).

tools/send-to-watch.py FILE [-s A] [-v 2.3] [-n NAME] [--sync]

Prints one line. Without -v the slot's version goes up by one; without -n the slot keeps its name.
OLLEE_WATCH_NAME (as the app shows it) and OLLEE_WATCH_ID (end of its address) guard against
sending to another watch. --sync then sends the next workout from the wger page.
"""
import argparse, hashlib, os, re, shlex, subprocess, sys, tempfile, time
import xml.etree.ElementTree as ET

APP = 'app.ollee.ollee_watch.ollee_watch'
LIMIT = 8158
PAGE = 'https://wger.kenblizzardcaron.com/'
T0 = time.time()
MISSED = []


class Stop(Exception):
    pass


def adb(*args, **kw):
    return subprocess.run(['adb', '-s', SERIAL, *args], stdin=subprocess.DEVNULL, capture_output=True, **kw)


def sh(cmd):
    return adb('shell', cmd).stdout.decode(errors='replace')


class Screen:
    def __init__(self):
        raw = sh('uiautomator dump /data/local/tmp/u.xml >/dev/null 2>&1; cat /data/local/tmp/u.xml; rm -f /data/local/tmp/u.xml')
        self.nodes = []
        try:
            tree = ET.fromstring(raw)
        except ET.ParseError:
            return
        for n in tree.iter('node'):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
            self.nodes.append({'t': n.get('text') or n.get('content-desc') or '', 'x': (x1 + x2) // 2, 'y': (y1 + y2) // 2,
                               'right': x2, 'click': n.get('clickable') == 'true', 'edit': n.get('class', '').endswith('EditText')})

    def find(self, pattern):
        return next((n for n in self.nodes if re.search(pattern, n['t'])), None)

    def trace(self):
        if os.environ.get('TRACE'):
            print(f'{time.time() - T0:5.1f} {self.labels()[:110]}', file=sys.stderr)

    def labels(self):
        return ' | '.join(n['t'].replace('\n', ' ')[:40] for n in self.nodes if n['t'])[:400]


def tap(n, x=None):
    sh(f"input tap {x or n['x']} {n['y']}")


def until(step, seconds, what):
    """Reads the screen and calls step(screen) until it returns something."""
    end = time.time() + seconds
    while True:
        s = Screen()
        s.trace()
        bad = s.find(r'(?i)firmware.*(update|available)|update.*firmware')
        if bad:
            raise Stop('the app is asking about a firmware update, so I left it alone')
        if s.find(r'^Check Bluetooth!'):
            MISSED.append(1)
            if len(MISSED) > 3:
                raise Stop("the watch didn't answer. Hold ALARM on its clock screen, then run this again")
            tap(s.find(r'^Got it!$'))
            end += 25
            continue
        again = s.find(r'^Connect$|^Reconnect|^Retry$|Tap to (re)?connect') if MISSED and not s.find(r'^(Connecting|Syncing|Updating|Done!)') else None
        if again:
            tap(again)
            continue
        got = step(s)
        if got:
            return got
        if time.time() > end:
            raise Stop(f'{what}. On screen: {s.labels()}')


def open_forge_apps():
    def step(s):
        if s.find(r'^Select File$'):
            return s
        load = s.find(r'^LOAD FROM FILE')
        if load:
            tap(load, WIDTH * 92 // 100)
        elif s.find(r'^Forge Apps'):
            tap(s.find(r'^Forge Apps'))
        elif s.find(r'\nTab 1 of'):
            name = os.environ.get('OLLEE_WATCH_NAME')
            if name and not s.find('^' + re.escape(name) + '$'):
                raise Stop(f'the app is not set to {name}')
            # No need to wait for the watch here: it connects while the file is picked.
            top = [n for n in s.nodes if n['click'] and n['y'] < HEIGHT // 8]
            if top:
                tap(max(top, key=lambda n: n['x']))
        elif s.find(r'^Settings$') is None and s.nodes:
            sh('input keyevent 4')
        elif not s.nodes:
            # The Databank tab's blinking preview can't be read, so go to the first tab.
            sh(f'input tap {WIDTH // 10} {HEIGHT * 91 // 100}')
    return until(step, 60, "couldn't reach Forge Apps (hold ALARM on the watch's clock screen to wake it)")


def choose(s, name):
    tap(s.find(r'^Select File$'))
    searched = []

    def step(s):
        if s.find(re.escape(name) + r'\n\d+ / '):
            return s
        hit = [n for n in s.nodes if n['t'] == name]
        box = s.find(r'^Search')
        if hit:
            tap(hit[-1])
        elif box and not searched:
            searched.append(1)
            sh(f"input tap {box['x']} {box['y']}; sleep 1; input text {name[:-3]}; input keyevent 66")
    return until(step, 30, "couldn't pick the file")


def send(args, data, name):
    s = choose(open_forge_apps(), name)
    def listed(s):
        return s if s.find(rf'^Forge {args.slot}\n(Empty|.* • )') and not s.find(r'^(Connecting|Syncing|Updating|Done!)') else None
    s = listed(s) or until(listed, 60, "the watch didn't connect (hold ALARM on its clock screen to wake it)")
    card = s.find(rf'^Forge {args.slot}\n')
    now = card['t'].split('\n', 1)[1]
    old, _, ver = now.partition(' • ')
    if now != 'Empty' and args.name and args.name != old and not args.replace:
        raise Stop(f'Forge {args.slot} holds "{now}". Add --replace to overwrite it')
    title = args.name or (old if now != 'Empty' else os.path.basename(args.file).split('.')[0])[:20]
    version = args.version or (re.sub(r'\d+$', lambda m: str(int(m[0]) + 1), ver) if ver else '1.0')
    major, minor = version.split('.')

    # The page can shift while typing (a banner comes or goes), so check the fields and fill them again if needed.
    values = [title, major, minor]
    for _ in range(3):
        f = [n for n in s.nodes if n['edit']]
        if len(f) == 3 and [n['t'] for n in f] == values:
            break
        if len(f) == 3:
            sh('; '.join(f"input tap {n['x']} {n['y']}; sleep 0.5; input keyevent 123; input keyevent {'67 ' * 20}; input text {shlex.quote(v.replace(' ', '%s'))}"
                         for n, v in zip(f, values)) + '; sleep 0.3; dumpsys input_method | grep -q mInputShown=true && input keyevent 4; sleep 0.5')
        s = Screen()
        s.trace()
    else:
        raise Stop("couldn't fill in the name and version")
    card = s.find(rf'^Forge {args.slot}\n')
    sh(f"input tap {card['x']} {card['y']}; sleep 0.3; input swipe {WIDTH // 2} {HEIGHT * 7 // 10} {WIDTH // 2} {HEIGHT * 4 // 10} 200; sleep 0.6")
    want = f'Sending "{title}" v{version} (file) → Forge {args.slot}'

    def ready(s):
        b = s.find(r'^Send to watch$')
        return b if b and any(n['t'] == want for n in s.nodes) else None
    b = until(ready, 8, f'the app does not say: {want}')
    if args.dry_run:
        return f'ready, not sent: {want}'
    tap(b)
    seen = []

    def done(s):
        bad = s.find(r'(?i)failed|timed out|error')
        if bad:
            raise Stop('the app says: ' + bad['t'])
        if s.find(r'^Uploading'):
            seen.append(1)
            return None
        return seen and s.find(rf'^Forge {args.slot}\n{re.escape(title)} • {re.escape(version)}$')
    until(done, 150, 'the upload did not finish')
    return f'sent {title} {version} to Forge {args.slot} ({len(data)} bytes)'


def close_app():
    sh(f'input keyevent 3; sleep 1.5; am kill {APP}')


def sync():
    close_app()
    sh(f"am start -a android.intent.action.VIEW -d {PAGE} {'-p ' + os.environ['OLLEE_BROWSER'] if os.environ.get('OLLEE_BROWSER') else ''}")
    old, alone = [], []

    def press(s):
        b = s.find(r'^Sync watch$')
        if b and s.find(r'is on your watch'):
            old.append(1)
        if b:
            tap(b)
        return b
    until(press, 25, 'the wger page did not open')
    watch = os.environ.get('OLLEE_WATCH_ID')

    def done(s):
        row, pair = watch and s.find(r'(?i)' + re.escape(watch)), s.find(r'^Pair$')
        # A nameless lone watch is fine once the scan has run a while: the page only writes to one running its face.
        found = [n for n in s.nodes if 'Ollee Watch' in n['t']]
        alone.append(1) if pair and len(found) == 1 else alone.clear()
        if not row and len(alone) >= 4:
            row = found[0]
        if row and pair:
            sh(f"input tap {row['x']} {row['y']}; sleep 0.6; input tap {pair['x']} {pair['y']}")
            return None
        bad = s.find(r"(?i)couldn't|didn't|can't (find|connect|reach)")
        if bad:
            raise Stop('the page says: ' + bad['t'])
        ok = s.find(r'is on your watch|mid-workout')
        if old and ok:
            return None
        old.clear()
        return ok
    return until(done, 75, 'the sync did not finish')['t']


def main():
    global SERIAL, WIDTH, HEIGHT
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('file', help='the built face, or the word sync to only sync the next wger workout')
    p.add_argument('-s', '--slot', default='A', choices='ABC')
    p.add_argument('-v', '--version')
    p.add_argument('-n', '--name')
    p.add_argument('--replace', action='store_true', help='overwrite a slot that holds another face')
    p.add_argument('--dry-run', action='store_true', help='stop before sending')
    p.add_argument('--sync', action='store_true', help='then sync the next wger workout')
    args = p.parse_args()
    data = b'' if args.file == 'sync' else open(args.file, 'rb').read()
    if len(data) > LIMIT:
        sys.exit(f'FAILED: {len(data)} bytes, the watch takes {LIMIT}')
    if args.version and not re.fullmatch(r'\d+\.\d+', args.version):
        sys.exit('FAILED: the version looks like 2.3')
    devs = re.findall(r'^(\S+)\tdevice$', subprocess.run(['adb', 'devices'], capture_output=True, text=True).stdout, re.M)
    SERIAL = os.environ.get('ANDROID_SERIAL') or (devs[0] if len(devs) == 1 else '')
    if not SERIAL:
        sys.exit(f'FAILED: {len(devs)} phones connected, set ANDROID_SERIAL')
    WIDTH, HEIGHT = map(int, re.findall(r'(\d+)x(\d+)', sh('wm size'))[-1])
    state = sh('dumpsys window | grep -E "mCurrentFocus|isKeyguardShowing"')
    if 'isKeyguardShowing=true' in state:
        sys.exit('FAILED: the phone is locked')
    back = re.search(r' ([\w.]+)/', state)
    name = f'forge-{hashlib.md5(data).hexdigest()[:6]}.js'
    code, out = 0, []
    try:
        if data:
            if adb('push', args.file, f'/sdcard/Download/{name}').returncode:
                raise Stop('could not copy the file to the phone')
            sh(f'monkey -p {APP} -c android.intent.category.LAUNCHER 1')
            out.append(send(args, data, name))
        if (args.sync or not data) and not args.dry_run:
            out.append(sync())
    except Stop as e:
        code = 1
        shot = os.path.join(tempfile.gettempdir(), 'send-to-watch.png')
        open(shot, 'wb').write(adb('exec-out', 'screencap', '-p').stdout)
        out.append(f'FAILED: {e} (picture: {shot})')
    finally:
        sh(f'rm -f /sdcard/Download/{name}')
        close_app()
        if back and back[1] != APP:
            sh(f'monkey -p {back[1]} -c android.intent.category.LAUNCHER 1')
    print('. '.join(out), f'[{time.time() - T0:.0f}s]')
    sys.exit(code)


main()
