'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const releases = require('../js/release-data.js');

function release(n, files = ['zip']) {
  const tag = 'v0.1.' + n;
  const asset = name => ({name, size: 1024 ** 3, state:'uploaded', digest:'sha256:' + 'b'.repeat(64)});
  return {
    tag_name: tag, prerelease: true, draft: false, published_at:'2026-03-' + n + 'T09:00:00Z',
    assets: [...files.map(ext => asset('Novae-Linux-' + tag + '.' + ext)),asset('SHA256SUMS')]
  };
}
test('most recently published complete build, including pre-releases', () => {
  const latest = releases.newest([release(16),release(28),release(19)]);
  assert.equal(latest.tag,'v0.1.28');
  assert.equal(latest.channel,'Pre-release');
  assert.equal(latest.size,'1.00 GiB');
  assert.equal(latest.files[0].hash,'b'.repeat(64));
});
test('sorts multi-volume ZIP sets, manifest is separate', () => {
  const latest = releases.newest([release(14,['zip','z02','z01'])]);
  assert.deepEqual(latest.files.map(f=>f.ext),['z01','z02','zip']);
  assert.equal(latest.size,'3.00 GiB');
});
test('ignores malformed metadata, unrelated ZIPs and incomplete uploads', () => {
  const draft = {...release(21),draft:true};
  const noSums = release(22);
  noSums.assets.pop();
  const partial = release(23);
  partial.assets[0].state='starter';
  const empty = release(24);
  empty.assets[0].size=0;
  const different = release(25);
  different.assets[0].name='Source.zip';
  const unsafe = {...release(25),tag_name:'v0.1.25/../other'};
  const broken = [draft,noSums,partial,empty,different,unsafe,release(26,['z01']),
    release(27,['z02','zip']),release(28,['z01','z01','zip']),release(29,['zip','zip']),null,{}];
  assert.equal(releases.newest(broken),undefined);
  assert.equal(releases.newest([...broken,release(14)]).tag,'v0.1.14');
  assert.equal(releases.newest({message:'rate limited'}),undefined);
});
test('known and unknown missing digests', () => {
  const known = release(26);
  const unknown = release(27);
  delete known.assets[0].digest;
  delete unknown.assets[0].digest;
  assert.equal(releases.newest([known]).files[0].hash,releases.fallback.files[0].hash);
  assert.equal(releases.newest([unknown]).files[0].hash,'');
});
test('file selection preserves volume order and requires complete sets', () => {
  const multi = releases.newest([release(14,['z01','zip'])]);
  const [a,b] = multi.files;
  assert.deepEqual(releases.matchFiles(multi,[b,a]).map(item => item.file),[a,b]);
  assert.deepEqual(releases.matchFiles(multi,[a]),[]);
  assert.deepEqual(releases.matchFiles(multi,[b,b]),[]);
  assert.deepEqual(releases.matchFiles(multi,[a,b,{name:'unrelated'}]),[]);
  assert.equal(releases.matchFiles(releases.fallback,[{name:'renamed.zip'}]).length,1);
});
