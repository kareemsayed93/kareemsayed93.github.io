/* كريم سيد — تفاعل الموقع */
(function () {
  'use strict';

  var isEn = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;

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

  /* ---------- الوضع الليلي / النهاري ---------- */
  var root = document.documentElement;
  var themeBtns = document.querySelectorAll('[data-theme-toggle]');
  var THEME_KEY = 'ks-theme';

  function storedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }
  function paintTheme() {
    var dark = root.getAttribute('data-theme') === 'dark';
    themeBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
      b.setAttribute('aria-label', isEn ? (dark ? 'Light mode' : 'Dark mode') : (dark ? 'الوضع النهاري' : 'الوضع الليلي'));
      b.setAttribute('title', isEn ? (dark ? 'Light mode' : 'Dark mode') : (dark ? 'الوضع النهاري' : 'الوضع الليلي'));
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0C1512' : '#15201B');
  }
  if (!root.getAttribute('data-theme')) {
    var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', storedTheme() || (sysDark ? 'dark' : 'light'));
  }
  paintTheme();
  themeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      paintTheme();
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function (e) {
      if (storedTheme()) return; // المستخدم اختار بنفسه، فكلامه هو الأول
      root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
      paintTheme();
    };
    if (mq.addEventListener) mq.addEventListener('change', onSys);
    else if (mq.addListener) mq.addListener(onSys);
  }

  /* ---------- المشغّل اللي تحت الصفحة ---------- */
  var TRACKS = {
    // التشغيل من يوتيوب، وده مكتوب في شريط المشغّل نفسه
    nashid: { id: 'H7fo5GE4DGk', title: isEn ? 'Zekrena · nasheed · YouTube' : 'ذكرينا · إنشودة · يوتيوب' },
    quran: { id: '-LNJ652iHBg', title: isEn ? 'Recitation · Al-Infitar · YouTube' : 'تلاوة · سورة الانفطار · يوتيوب' }
  };
  var mini = document.getElementById('mini');
  var miniFrame = document.getElementById('mini-frame');
  var miniTitle = document.getElementById('mini-title');

  function openMini(key, label) {
    var t = TRACKS[key];
    if (!t || !mini || !miniFrame) return;
    mini.hidden = false;
    if (miniTitle) miniTitle.textContent = label || t.title;
    miniFrame.innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + t.id +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' + (label || t.title) +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
  }
  function closeMini() {
    if (!mini || !miniFrame) return;
    mini.hidden = true;
    miniFrame.innerHTML = '';
  }
  document.querySelectorAll('[data-listen]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.listen-card');
      var h = card ? card.querySelector('h3') : null;
      openMini(btn.getAttribute('data-listen'), h ? h.textContent.trim() : '');
    });
  });
  var miniClose = document.querySelector('[data-mini-close]');
  if (miniClose) miniClose.addEventListener('click', closeMini);

  /* ---------- الحجز: mailto من غير أي سيرفر ---------- */
  var bookModal = document.getElementById('book');
  var lastFocus = null;

  function openBook() {
    if (!bookModal) return;
    lastFocus = document.activeElement;
    bookModal.hidden = false;
    document.body.classList.add('no-scroll');
    var first = bookModal.querySelector('input, select, textarea, button');
    if (first) first.focus();
  }
  function closeBook() {
    if (!bookModal) return;
    bookModal.hidden = true;
    document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-book]').forEach(function (b) {
    b.addEventListener('click', openBook);
  });
  document.querySelectorAll('[data-book-close]').forEach(function (b) {
    b.addEventListener('click', closeBook);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (bookModal && !bookModal.hidden) closeBook();
    else closeMini();
  });

  var bookForm = document.getElementById('book-form');
  if (bookForm) {
    bookForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var to = bookForm.getAttribute('data-mail');
      var d = new FormData(bookForm);
      var name = (d.get('name') || '').toString().trim();
      var date = (d.get('date') || '').toString();
      var type = (d.get('type') || '').toString();
      var msg = (d.get('msg') || '').toString().trim();
      var subject = isEn
        ? 'Booking request — ' + (type || 'event') + ' — ' + date
        : 'طلب حجز — ' + (type || 'مناسبة') + ' — ' + date;
      var body = isEn
        ? 'Name: ' + name + '\nEvent: ' + type + '\nDate: ' + date + '\n\n' + msg
        : 'الاسم: ' + name + '\nالمناسبة: ' + type + '\nالتاريخ: ' + date + '\n\n' + msg;
      window.location.href = 'mailto:' + to +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    });
  }

  /* ---------- المشاركة ---------- */
  document.querySelectorAll('[data-share]').forEach(function (box) {
    var url = box.getAttribute('data-url') || window.location.href;
    var text = box.getAttribute('data-text') || document.title;
    box.querySelectorAll('[data-share-to]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kind = btn.getAttribute('data-share-to');
        if (kind === 'copy') {
          var original = btn.getAttribute('data-label') || btn.textContent;
          var done = function () {
            btn.classList.add('is-done');
            btn.textContent = isEn ? 'Copied ✓' : 'اتنسخ ✓';
            setTimeout(function () {
              btn.classList.remove('is-done');
              btn.textContent = original;
            }, 1800);
          };
          var fallback = function () {
            var ta = document.createElement('textarea');
            ta.value = url;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.top = '-1000px';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); done(); } catch (e) {}
            document.body.removeChild(ta);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(done, fallback);
          } else {
            fallback();
          }
          return;
        }
        var shareUrl = kind === 'wa'
          ? 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url)
          : 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
        window.open(shareUrl, '_blank', 'noopener');
      });
    });
  });

  /* ---------- معاينة فيديو قصيرة على البلاطات (ديسكتوب بس) ---------- */
  var canHover = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canHover && !reduceMotion && window.innerWidth >= 900) {
    document.querySelectorAll('[data-preview]').forEach(function (tile) {
      var thumb = tile.querySelector('.thumb');
      var id = tile.getAttribute('data-preview');
      if (!thumb || !id) return;
      var timer = null;
      var box = null;

      tile.addEventListener('mouseenter', function () {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          if (!box) {
            box = document.createElement('span');
            box.className = 'tile-preview';
            box.innerHTML =
              '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
              '?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=' + id +
              '" tabindex="-1" aria-hidden="true" allow="autoplay; encrypted-media; picture-in-picture"></iframe>';
            thumb.appendChild(box);
          }
          requestAnimationFrame(function () { if (box) box.classList.add('is-on'); });
        }, 280);
      });

      tile.addEventListener('mouseleave', function () {
        if (timer) clearTimeout(timer);
        if (!box) return;
        box.classList.remove('is-on');
        var dying = box;
        box = null;
        setTimeout(function () { if (dying && dying.parentNode) dying.parentNode.removeChild(dying); }, 320);
      });
    });
  }
})();
