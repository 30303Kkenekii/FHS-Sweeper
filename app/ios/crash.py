# Prints the useful part of an iPhone crash report (.ips): why it stopped and where. Used by try.sh
import json, sys
d = json.loads(open(sys.argv[1]).read().split('\n', 1)[1])
print('CRASH', d.get('exception'), d.get('termination'), json.dumps(d.get('asi')))
images = d.get('usedImages', [])
def show(frames):
    for f in frames[:30]: print('  ', images[f['imageIndex']].get('name', '?'), f.get('symbol', hex(f.get('imageOffset', 0))), f.get('sourceFile', ''), f.get('sourceLine', ''))
if d.get('lastExceptionBacktrace'): print('exception thrown at'); show(d['lastExceptionBacktrace'])
for t in d.get('threads', []):
    if t.get('triggered'): print('crashed thread', t.get('queue', '')); show(t['frames'])
