// The bots of a battle royale in Quicksand, on a thread of their own so they can never make the page stutter. QS.herdBox in quicksand.js does the work; the page also runs it by itself where threads aren't allowed
importScripts("quicksand.js" + location.search);
const box = QS.herdBox(postMessage);
onmessage = e => box.hear(e.data);
setInterval(box.beat, 16);
