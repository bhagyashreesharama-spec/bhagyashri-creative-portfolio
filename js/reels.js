/* KB reels: show the first 15, reveal the rest on demand. */
(function () {
  'use strict';
  var row = document.getElementById('kbReels'), btn = document.getElementById('kbMore');
  if (!row || !btn) return;
  var total = row.querySelectorAll('.reel').length;
  btn.textContent = 'Show all ' + total + ' reels';
  btn.addEventListener('click', function () {
    var open = row.classList.toggle('collapsed') === false;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? 'Show fewer reels' : 'Show all ' + total + ' reels';
    if (open) [].forEach.call(row.querySelectorAll('.reel'), function (r) { r.classList.add('in'); });
    else row.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
})();
