/* Novae Linux site interactions. The terminal is a local, simulated preview. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const pressed = (group, value) => {
    for (const button of all('[data-' + group + ']')) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-' + group) === value));
    }
  };

  $('#year').textContent = new Date().getFullYear();
  const nav = $('#nav');
  const menu = $('#menu-button');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!$('#header').contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const links = all('#nav a[href^="#"]');
  const targets = links.map(a => $(a.hash));
  let scheduled = false;
  function highlight() {
    scheduled = false;
    const threshold = Math.min(innerHeight * 0.4, 270);
    let active = 0;
    targets.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) active = index;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = links.length - 1;
    const download = $('#download').getBoundingClientRect();
    if (download.top <= threshold && download.bottom > threshold) active = -1;
    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', () => {
    if (!scheduled) requestAnimationFrame(highlight);
    scheduled = true;
  }, {passive: true});
  window.addEventListener('resize', () => {
    if (innerWidth > 875) setMenu(false);
    highlight();
  });
  highlight();

  // A fixed star field keeps the composition stable between visits.
  const stars = document.createDocumentFragment();
  for (let i = 1; i <= 63; i++) {
    const dot = document.createElement('i');
    dot.style.left = (i * 43.27 % 100) + '%';
    dot.style.top = (i * i * 2.43 % 78) + '%';
    dot.style.animationDelay = -(i * 0.87 % 11) + 's';
    dot.style.animationDuration = (3 + i * 0.391 % 4) + 's';
    stars.append(dot);
  }
  $('#starlight').append(stars);

  for (const button of all('[data-close]')) {
    button.addEventListener('click', () => button.closest('dialog').close());
  }
  for (const dialog of all('dialog')) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }
  const art = $('#art');
  const artImage = $('#wallpaper');
  const gallery = [
    {name: 'Orbit', image: 'assets/orbit.webp', original: 'assets/orbit.png',
     file: 'Novae-Orbit.png', alt: artImage.alt},
    {name: 'Novae', image: 'assets/desktop.webp', original: 'assets/desktop.webp',
     file: 'Novae-Desktop.webp', alt: $('.desk-bg').alt}
  ];
  let slide = 0;
  function showArtwork(index) {
    slide = (index + gallery.length) % gallery.length;
    const item = gallery[slide];
    artImage.src = item.image;
    artImage.alt = item.alt;
    $('#art-name').firstChild.nodeValue = item.name + ' ';
    $('#art-count').textContent = '0' + (slide + 1) + ' / 02';
    $('#save-art').href = item.original;
    $('#save-art').download = item.file;
  }
  $('#view-art').addEventListener('click', () => {
    showArtwork(0);
    art.showModal();
  });
  $('#next').addEventListener('click', () => showArtwork(slide + 1));
  $('#prev').addEventListener('click', () => showArtwork(slide - 1));
  art.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') showArtwork(slide + 1);
    if (event.key === 'ArrowLeft') showArtwork(slide - 1);
  });
  let touchX;
  artImage.addEventListener('touchstart', event => {
    touchX = event.touches[0].clientX;
  }, {passive: true});
  artImage.addEventListener('touchend', event => {
    const dx = event.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 48) showArtwork(slide + (dx < 0 ? 1 : -1));
  });

  // Preview windows live inside a single screen, including while enlarged.
  const preview = $('#preview');
  const stage = $('.tour-stage');
  const expanded = $('#expanded');
  const expand = $('#expand');
  const simWindow = $('#window');
  const input = $('#prompt');
  const history = $('#history');
  const terminal = $('#terminal');
  const mobileCopy = document.createElement('span');
  mobileCopy.className = 'tour-mobile-copy';
  $('.tour-options').append(mobileCopy);
  const titles = {files: 'Home — Dolphin', terminal: 'Kitty · Browser demo', settings: 'Appearance — System Settings'};
  function openView(name, focus = false) {
    const view = name === 'boot' || name === 'terminal' ? name : 'desktop';
    preview.dataset.mode = view;
    pressed('view', view);
    mobileCopy.textContent = $('.tour-options [data-view="' + view + '"] .option-description').textContent;
    $('.boot-screen').hidden = view !== 'boot';
    $('.boot-label').hidden = view !== 'boot';
    $('.screen-tools .switch').hidden = view === 'boot';
    simWindow.hidden = !titles[name];
    $('#window-title').textContent = titles[name] || '';
    all('.window-body').forEach(el => { el.hidden = el.id !== name; });
    if (view === 'terminal') {
      if (!history.childElementCount) showSystem();
      if (focus && !matchMedia('(pointer:coarse)').matches) input.focus({preventScroll: true});
      terminal.scrollTop = terminal.scrollHeight;
    }
  }
  function applyTheme(theme) {
    preview.dataset.theme = theme;
    pressed('theme-choice', theme);
  }
  all('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
    applyTheme(button.dataset.themeChoice);
  }));
  all('[data-view]').forEach(button => button.addEventListener('click', () => openView(button.dataset.view, true)));
  all('[data-open]').forEach(button => button.addEventListener('click', () => {
    openView(button.dataset.open, true);
    if (simWindow.contains(button)) $('.plasma-panel button').focus({preventScroll:true});
  }));
  openView('desktop');
  expand.addEventListener('click', () => {
    if (expanded.open) return expanded.close();
    expanded.showModal();
    expanded.append(preview);
    $('#expand use').setAttribute('href', '#i-Minimize2');
    $('#expand span').textContent = 'Reduce';
    if (preview.dataset.mode === 'terminal') terminal.scrollTop = terminal.scrollHeight;
  });
  expanded.addEventListener('close', () => {
    stage.prepend(preview);
    $('#expand use').setAttribute('href', '#i-Maximize2');
    $('#expand span').textContent = 'Expand';
    expand.focus({preventScroll: true});
  });
  function clock() {
    $('.clock').textContent = new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});
  }
  clock();
  setInterval(clock, 10000);

  function print(line, style = '') {
    const el = document.createElement('div');
    el.className = style;
    el.textContent = line;
    history.append(el);
    if (history.childElementCount > 140) history.firstChild.remove();
    terminal.scrollTop = terminal.scrollHeight;
  }
  function showSystem() {
    print('✦  Novae Linux 0.1  ·  x86_64', 'prompt');
    print('Kernel   7.4.0-novae-1\nDesktop  KDE Plasma\nTheme    ' +
      (preview.dataset.theme === 'dark' ? 'NovaeDark' : 'NovaeLight') + '\nShell    fish');
    print('Type help to explore this demo.');
  }
  const commands = [];
  let cursor = 0;
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      cursor = Math.max(0, Math.min(commands.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
      input.value = commands[cursor] || '';
    }
  });
  terminal.addEventListener('click', () => {
    if (!window.getSelection().toString()) input.focus({preventScroll: true});
  });
  $('#command').addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim().replace(/\s+/g,' ');
    input.value = '';
    if (!text) return;
    if (commands.length === 60) commands.shift();
    cursor = commands.push(text);
    print('novae@live ~ ❯ ' + text, 'prompt');
    switch (text) {
      case 'help': print('fastfetch · whoami · uname -r · ls · pwd\nnovae-theme light · novae-theme dark\nclear · exit'); break;
      case 'fastfetch': showSystem(); break;
      case 'whoami': print('novae'); break;
      case 'uname -r': print('7.4.0-novae-1'); break;
      case 'pwd': print('/home/novae'); break;
      case 'ls': print('Desktop  Documents  Downloads  Music  Pictures  Videos'); break;
      case 'novae-theme dark': case 'novae-theme light':
        applyTheme(text.split(' ')[1]);
        print(preview.dataset.theme === 'dark' ? 'NovaeDark applied' : 'NovaeLight applied'); break;
      case 'clear': history.replaceChildren(); break;
      case 'exit': openView('desktop'); $('.plasma-panel button').focus({preventScroll:true}); break;
      default: print('Unknown demo command. Type help to see the list.');
    }
  });

  all('[data-method]').forEach(button => button.addEventListener('click', () => {
    const method = button.dataset.method;
    pressed('method', method);
    all('.steps .vm, .steps .usb').forEach(el => { el.hidden = !el.classList.contains(method); });
  }));
})();

// Keep each screenshot intact in the card, lightbox and original PNG link.
(() => {
  const dialog = document.getElementById('session-dialog');
  const cards = Array.from(document.querySelectorAll('button.session-image'));
  let current = 0;
  function show(index) {
    current = (index + cards.length) % cards.length;
    const card = cards[current];
    const image = card.querySelector('img').cloneNode();
    image.loading = 'eager';
    dialog.querySelector('h3').textContent = card.closest('article').querySelector('h3').textContent;
    dialog.querySelector('.session-image').replaceChildren(image);
    dialog.querySelector('.session-original').href = image.src;
  }
  cards.forEach((card, index) => card.addEventListener('click', () => {
    show(index);
    dialog.showModal();
  }));
  dialog.querySelector('.session-prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.session-next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
})();
