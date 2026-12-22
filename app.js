/* كريم سيد — تفاعل الموقع */
(function () {
  'use strict';

  /* ---------- sticky header shadow ---------- */
  var head = document.querySelector('.site-head');
  if (head) {
    var onScroll = function () {
      head.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }
  // أمان: أي عنصر ظاهر في الشاشة يبان خلال نص ثانية مهما حصل
  setTimeout(function () {
    reveals.forEach(function (el) {
      if (el.classList.contains('is-in')) return;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
    });
  }, 500);
  setTimeout(function () {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }, 2500);

  /* ---------- lite video players ---------- */
  var players = document.querySelectorAll('.player[data-video]');
  players.forEach(function (player) {
    var id = player.getAttribute('data-video');
    if (!id) return;

    if (!player.querySelector('.poster')) {
      var poster = player.getAttribute('data-poster');
      var title = player.getAttribute('data-title') || '';
      var btn = document.createElement('button');
      btn.className = 'poster';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'شغّل الفيديو' + (title ? ': ' + title : ''));

      var img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = title || 'فيديو';
      img.src = poster || ('https://i.ytimg.com/vi/' + id + '/hqdefault.jpg');
      img.onerror = function () {
        if (!img.dataset.fb) {
          img.dataset.fb = '1';
          img.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
        }
      };

      var playWrap = document.createElement('span');
      playWrap.className = 'play';
      var circle = document.createElement('span');
      circle.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
      playWrap.appendChild(circle);

      btn.appendChild(img);
      btn.appendChild(playWrap);
      player.appendChild(btn);

      if (title) {
        var cap = document.createElement('span');
        cap.className = 'player-cap';
        cap.textContent = title;
        player.appendChild(cap);
      }
    }

    player.addEventListener('click', function (ev) {
      var posterEl = ev.target.closest('.poster');
      if (!posterEl) return;
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      iframe.title = player.getAttribute('data-title') || 'فيديو';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.setAttribute('loading', 'lazy');
      player.innerHTML = '';
      player.appendChild(iframe);
    });
  });

  /* ---------- PWA install ---------- */
  var deferred = null;
  var installBtns = document.querySelectorAll('[data-install]');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    document.body.classList.add('can-install');
  });
  installBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () {
        deferred = null;
        document.body.classList.remove('can-install');
      });
    });
  });
  window.addEventListener('appinstalled', function () {
    document.body.classList.remove('can-install');
    deferred = null;
  });

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();
