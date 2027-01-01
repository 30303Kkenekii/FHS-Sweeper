#!/bin/bash
# Starts the app on a simulated iPhone, lets it test itself from the inside (DUEL_TEST, see main.swift) and takes pictures. Run by .github/workflows/app.yml
set -u
mkdir -p build/shots; ID=io.github.nova.duel
xcrun simctl list runtimes | grep iOS
DEV=$(xcrun simctl list devices available | grep -E 'iPhone 1[5-9]' | head -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null
xcrun simctl install "$DEV" build/sim/Payload/Duel.app
run() { # name, seconds to wait, script
  xcrun simctl terminate "$DEV" $ID 2> /dev/null; SIMCTL_CHILD_DUEL_TEST="$3" ${4:+env SIMCTL_CHILD_DUEL_PACKED=1} xcrun simctl launch "$DEV" $ID > /dev/null; sleep "$2"
  xcrun simctl io "$DEV" screenshot "build/shots/$1.png" > /dev/null 2>&1
  F="$(xcrun simctl get_app_container "$DEV" $ID data)/Documents/test.txt"; echo "== $1: $(cat "$F" 2> /dev/null || echo 'NO ANSWER')" | tee -a build/shots/test.txt; rm -f "$F"
}
W='const wait = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id);'
run home 14 "$W await wait(6000); localStorage.setItem('tryKept', 'yes'); document.querySelector('#lbs [data-v=pl]').click(); await wait(2500); return JSON.stringify({ app: window.NOVA_APP, from: location.href, size: innerWidth + 'x' + innerHeight, chip: document.querySelector('.nv-chip').textContent, toNova: !!document.querySelector('.nv-top a[href^=index]'), ping: document.querySelector('.nv-ping').innerText.trim(), buzz: !!webkit.messageHandlers.buzz, ranks: document.querySelectorAll('#lb .row').length, font: document.fonts.check('20px \"Jersey 10\"') })" packed
# a made-up name with a wrong password: the answer shows that the login server can be reached from the app
run login 12 "$W await wait(3500); document.querySelector('.nv-chip').click(); await wait(300); const i = document.querySelectorAll('.nv-lbox input'); i[0].value = 'zz_app_check_zz'; i[1].value = 'not-a-password'; document.querySelector('.nv-lbox .go').click(); await wait(3500); return JSON.stringify({ kept: localStorage.getItem('tryKept'), says: document.querySelector('.nv-lerr').textContent })" packed
run fight 11 "$W await wait(2500); document.querySelector('[data-m=bots]').click(); await wait(400); document.querySelector('#p-map button:nth-child(2)').click(); \$('s-go').click(); await wait(3600); return JSON.stringify({ body: document.body.className, bar: \$('bar').innerText, screen: innerWidth + 'x' + innerHeight, safe: ['l','r','t','b'].map(k => document.body.style.getPropertyValue('--s' + k)).join(' ') })" packed
run pause 11 "$W await wait(2500); document.querySelector('[data-m=bots]').click(); await wait(400); \$('s-go').click(); await wait(2500); \$('quit').click(); await wait(300); return JSON.stringify({ paused: !\$('pause').hidden, buzz: !\$('ps-bz').hidden })" packed
run reload 14 "const n = +(sessionStorage.getItem('n') || 0) + 1; sessionStorage.setItem('n', n); if (n < 2) { setTimeout(() => location.reload(), 1500); return 'first'; } await new Promise(r => setTimeout(r, 2500)); return 'second time, app: ' + window.NOVA_APP + ', title: ' + document.title" packed
# the page from the site, like on a real phone with internet
run live 16 "$W await wait(6000); return JSON.stringify({ live: !!document.querySelector('meta[name=nova-build]'), app: window.NOVA_APP, ver: DUEL.VER, title: document.title, toNova: !!document.querySelector('.nv-top a[href^=index]'), ping: document.querySelector('.nv-ping').innerText.trim() })"
# how the icon looks among others: the home screen after the app is gone
xcrun simctl terminate "$DEV" $ID 2> /dev/null; sleep 3; xcrun simctl io "$DEV" screenshot build/shots/icon.png > /dev/null 2>&1
xcrun simctl shutdown "$DEV"
# the app closed by itself: say where
for f in $(ls -t ~/Library/Logs/DiagnosticReports/Duel*.ips 2> /dev/null | head -1); do echo "CRASHED, see $f"; python3 app/ios/crash.py "$f" | tee -a build/shots/test.txt; done
! grep -qE 'NO ANSWER|FAILED|CRASH' build/shots/test.txt && grep -q '"app":true' build/shots/test.txt && grep -q 'second time, app: true' build/shots/test.txt
