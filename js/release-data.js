/* Adapt public GitHub release metadata to Novae's ZIP + SHA256SUMS layout.
 * The download host and repository are fixed, including for future releases. */
const NovaeReleases = (() => {
  'use strict';
  const repo = 'Shervin26-null/Novae-Linux';
  const url = 'https://github.com/' + repo + '/releases';
  const api = 'https://api.github.com/repos/' + repo + '/releases?per_page=30';
  const fallback = {
    tag: 'v0.1.26',
    channel: 'Pre-release',
    size: '1.76 GB',
    files: [{
      name: 'Novae-Linux-v0.1.26.zip',
      hash: '1d664e217716e314592943ed2912a82bc98cd22c5330c39569ecbd61d8332272'
    }]
  };

  function size(bytes) {
    if (bytes < 1024 ** 2) return Math.ceil(bytes / 1024) + ' KiB';
    if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + ' MiB';
    return (bytes / 1024 ** 3).toFixed(2) + ' GiB';
  }

  function parse(release) {
    if (!release || release.draft || !Array.isArray(release.assets)) return;
    const tag = release.tag_name;
    if (typeof tag !== 'string' || !/^v\d{1,4}\.\d{1,4}\.\d{1,8}(?:-[a-zA-Z0-9.-]{1,24})?$/.test(tag)) return;
    const base = 'Novae-Linux-' + tag + '.';
    const files = [];
    let sums = false;
    for (const asset of release.assets) {
      if (!asset || typeof asset.name !== 'string') continue;
      const manifest = asset.name === 'SHA256SUMS';
      if (!manifest && !asset.name.startsWith(base)) continue;
      const ext = asset.name.slice(base.length);
      if (!manifest && !/^(?:zip|z[0-9]{2,3})$/.test(ext)) continue;
      if (asset.state !== 'uploaded' || !Number.isSafeInteger(asset.size) || asset.size <= 0) return;
      if (manifest) {
        sums = true;
        continue;
      }
      const match = /^sha256:([a-f0-9]{64})$/i.exec(asset.digest || '');
      files.push({name: asset.name, size: asset.size, hash: match ? match[1].toLowerCase() : '', ext});
    }
    if (!sums || !files.length) return;
    // A valid set is .zip alone, or .z01, .z02, ... followed by exactly one .zip.
    const rank = item => item.ext === 'zip' ? Infinity : Number(item.ext.slice(1));
    files.sort((a,b) => rank(a) - rank(b));
    if (files.some((f,i) => f.ext !== (i === files.length - 1 ? 'zip' : 'z' + String(i + 1).padStart(2,'0')))) return;
    if (tag === fallback.tag && files.length === 1 && !files[0].hash) files[0].hash = fallback.files[0].hash;
    const total = files.reduce((total,file) => total + file.size, 0);
    return {tag, channel: release.prerelease ? 'Pre-release' : 'Release', files, size: size(total)};
  }

  function newest(list) {
    if (!Array.isArray(list)) return;
    const candidates = list.filter(r => r && Number.isFinite(Date.parse(r.published_at)))
      .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at));
    for (const release of candidates) {
      const result = parse(release);
      if (result) return result;
    }
  }

  function matchFiles(release, selected) {
    if (!selected.length) return [];
    if (release.files.length === 1 && selected.length === 1)
      return [{file: selected[0], expected: release.files[0]}];
    const byName = new Map(selected.map(file => [file.name, file]));
    if (byName.size !== selected.length || selected.length !== release.files.length) return [];
    if (release.files.some(item => !byName.has(item.name))) return [];
    return release.files.map(expected => ({file: byName.get(expected.name), expected}));
  }

  return {api, url, fallback, size, newest, matchFiles};
})();
if (typeof module !== 'undefined') module.exports = NovaeReleases;
