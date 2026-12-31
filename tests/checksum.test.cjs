'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

// Exercise the actual browser worker with a file-like object, without allocating an ISO.
global.self = global;
global.importScripts = path => require('../js/' + path);
require('../js/checksum-worker.js');
const block = Buffer.alloc(2 * 1024 * 1024);
for (let i=0; i<block.length; i++) block[i] = i % 251;

async function compare(size) {
  const reference = crypto.createHash('sha256');
  let digest, progress = 0;
  global.postMessage = msg => {
    assert(!msg.error,msg.error);
    if (msg.progress) {
      assert(msg.progress > progress && msg.progress <= 1);
      progress = msg.progress;
    }
    if (msg.hash) digest = msg.hash;
  };
  const file = {
    size,
    slice(start, end) {
      const part = block.subarray(0, Math.min(size, end) - start);
      reference.update(part);
      return {arrayBuffer:() => part.buffer.slice(0, part.length)};
    }
  };
  await global.onmessage({data:file});
  assert.equal(digest, reference.digest('hex'), 'Incorrect hash for ' + size + ' bytes');
  assert.equal(progress, size ? 1 : 0);
}
test('SHA-256 agrees with Node around block, padding and chunk boundaries',async () => {
  for (const size of [0,1,55,56,63,64,65,32768,32769,2097151,2097152,2097153]) await compare(size);
});
test('read failures return an error',async () => {
  let result;
  global.postMessage = msg => { result = msg; };
  await global.onmessage({data:{size:64, slice(){ throw Error('Read failed'); }}});
  assert.match(result.error,/Could not read/);
});
test('large-file bit counts above 512 MiB', {skip:!process.env.LARGE_TESTS}, async () => {
  await compare(536870991);
  await compare(1889785610);
});
