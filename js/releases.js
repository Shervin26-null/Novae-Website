/* Enhance the working static release links and provide a local integrity check. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const releases = NovaeReleases;
  const checker = $('#checker');
  const picker = $('#file-picker');
  const drop = $('#drop');
  const result = $('#result');
  const progress = $('#progress');
  const cancel = $('#cancel');
  const status = $('#release-status');
  const copyText = $('#verify-copy').textContent;
  let current = releases.fallback;
  let locked = false;
  let worker = null;

  function element(tag, value, className = '') {
    const node = document.createElement(tag);
    node.textContent = value;
    node.className = className;
    return node;
  }
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    const use = document.createElementNS(ns,'use');
    svg.setAttribute('class','icon');
    svg.setAttribute('aria-hidden','true');
    use.setAttribute('href','#i-' + name);
    svg.append(use);
    return svg;
  }
  function showRelease(release) {
    current = release;
    const base = releases.url + '/download/' + release.tag + '/';
    all('[data-version]').forEach(node => { node.textContent = release.tag; });
    all('[data-channel]').forEach(node => { node.textContent = release.channel; });
    $('#notes').href = releases.url + '/tag/' + release.tag;
    $('#sums').href = $('#manifest-link').href = base + 'SHA256SUMS';
    $('#build-size').textContent = release.size;
    const multi = release.files.length > 1;
    const verify = release.files.every(file => Boolean(file.hash));
    $('#file-guide').textContent = multi
      ? 'Download all ' + release.files.length + ' files to one folder. Open the final .zip in 7-Zip to extract the ISO.'
      : 'Download the ZIP and extract it to get the bootable ISO.';
    $('#verify-ui').hidden = !verify;
    $('.digests').hidden = !verify;
    $('#verify-copy').textContent = !verify
      ? 'GitHub did not provide all the file digests. Check the original downloads with the release checksum file below.'
      : multi ? 'Select all ' + release.files.length + ' parts together with their original file names. Your browser checks each part locally before extraction.'
      : copyText;
    const downloads = $('#volumes');
    const hashes = $('#hash-list');
    downloads.replaceChildren();
    hashes.replaceChildren();
    release.files.forEach((file,index) => {
      const ext = file.name.slice(file.name.lastIndexOf('.'));
      const label = multi ? 'Part ' + (index + 1) + ' · ' + ext : 'Download ISO';
      const link = element('a',label,multi ? 'btn secondary part' : 'btn primary');
      link.prepend(icon('Download'));
      link.append(element('span',multi ? releases.size(file.size) : '(ZIP)'));
      link.title = file.name;
      link.href = base + file.name;
      downloads.append(link);
      if (!file.hash) return;
      const btn = element('button','','copy');
      btn.type = 'button';
      btn.dataset.copy = file.hash;
      btn.setAttribute('aria-label','Copy SHA-256 checksum for ' + file.name);
      btn.append(element('code',file.hash),icon('Copy'));
      hashes.append(element('div',file.name),btn);
    });
  }

  // Never change assets halfway through downloading or checking a release.
  function lockRelease() {
    locked = true;
  }
  for (const control of [$('#volumes'),$('#sums'),$('#notes')]) {
    control.addEventListener('pointerdown',lockRelease);
    control.addEventListener('click',lockRelease);
  }
  async function refresh() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),6500);
    try {
      const response = await fetch(releases.api, {
        credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal,
        headers: {Accept:'application/vnd.github+json'}
      });
      if (!response.ok) throw new Error('GitHub unavailable');
      const release = releases.newest(await response.json());
      if (!release) throw new Error('No matching build');
      if (!locked) showRelease(release);
      if (locked && release.tag !== current.tag) {
        status.textContent = 'Showing ' + current.tag + ' for this download. Reload for the newest files.';
      } else {
        status.textContent = 'Release files from GitHub · ' + release.tag;
      }
    } catch {
      status.textContent = 'Showing saved release ' + current.tag + '. Check GitHub for newer builds.';
    } finally {
      clearTimeout(timeout);
    }
  }
  showRelease(current);
  refresh();

  function openChecker() {
    lockRelease();
    checker.showModal();
  }
  $('#verify').addEventListener('click',openChecker);
  $('#faq-check').addEventListener('click',openChecker);
  checker.addEventListener('click', async event => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.classList.add('done');
      button.querySelector('use').setAttribute('href','#i-ClipboardCheck');
      setTimeout(() => {
        button.classList.remove('done');
        button.querySelector('use').setAttribute('href','#i-Copy');
      },1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.querySelector('code'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.title = 'Text selected. Copy it using your browser.';
    }
  });

  function stop() {
    if (worker) worker.terminate();
    worker = null;
    progress.hidden = cancel.hidden = true;
    drop.disabled = false;
    picker.value = '';
  }
  function fail(message) {
    stop();
    const line = element('div',message,'error');
    line.prepend(icon('CircleAlert'));
    result.replaceChildren(line);
  }
  function verifyFiles(files) {
    if (!files.length || worker) return;
    const queue = releases.matchFiles(current,Array.from(files));
    if (!queue.length) {
      const msg = current.files.length > 1
        ? 'Select all parts for ' + current.tag + ' with their original names. See Expected checksums for the list.'
        : 'Choose one ZIP archive for ' + current.tag + '.';
      return fail(msg);
    }
    const error = 'Local verification is unavailable. Use the Linux command below.';
    try {
      // The standalone HTML preview supplies a bundled worker URL.
      worker = new Worker(window.NovaeWorkerURL || 'js/checksum-worker.js');
    } catch {
      return fail(error);
    }
    const running = worker;
    result.replaceChildren();
    progress.value = 0;
    progress.hidden = cancel.hidden = false;
    drop.disabled = true;
    let index = 0;
    let passed = true;
    let line;
    function next() {
      const item = queue[index];
      line = element('div','Checking ' + item.file.name + '…');
      result.append(line);
      running.postMessage(item.file);
    }
    running.onerror = () => { if (running === worker) fail(error); };
    running.onmessage = ({ data }) => {
      if (running !== worker) return;
      if (data.error) return fail(data.error);
      const item = queue[index];
      if (data.progress !== undefined) {
        progress.value = (index + data.progress) / queue.length;
        line.textContent = 'Checking ' + item.file.name + ' · ' + Math.floor(data.progress * 100) + '%';
        return;
      }
      const match = data.hash === item.expected.hash;
      passed = passed && match;
      line.className = match ? 'success' : 'error';
      line.textContent = item.file.name + (match ? ' · SHA-256 matches' : ' · Checksum mismatch');
      line.prepend(icon(match ? 'CheckCircle2' : 'CircleAlert'));
      index++;
      if (index < queue.length) return next();
      stop();
      result.append(element('div',passed
        ? 'Verified against the ' + current.tag + ' archive checksums. You can now extract the ISO.'
        : 'Do not use the affected files. Download them again and repeat the check.'));
    };
    next();
  }
  drop.addEventListener('click', () => picker.click());
  picker.addEventListener('change', () => verifyFiles(picker.files));
  drop.addEventListener('dragover', event => {
    event.preventDefault();
    if (!worker) drop.classList.add('dragging');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  drop.addEventListener('drop', event => {
    event.preventDefault();
    drop.classList.remove('dragging');
    verifyFiles(event.dataTransfer.files);
  });
  cancel.addEventListener('click', () => {
    stop();
    result.textContent = 'Verification stopped.';
  });
  checker.addEventListener('close', () => {
    stop();
    result.replaceChildren();
    drop.classList.remove('dragging');
    $('.digests').open = false;
  });
})();
