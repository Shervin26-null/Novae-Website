/* One file per message. Read locally in bounded chunks, including on mobile. */
'use strict';
importScripts('vendor/sha256.js');

self.onmessage = async ({ data: file }) => {
  try {
    const hash = new self.SHA256();
    const chunk = 2 * 1024 * 1024;
    for (let offset = 0; offset < file.size; offset += chunk) {
      const part = file.slice(offset, offset + chunk);
      const data = new Uint8Array(await part.arrayBuffer());
      for (let i = 0; i < data.length; i += 32768) {
        hash.update(data.subarray(i, i + 32768));
      }
      self.postMessage({ progress: Math.min(offset + chunk, file.size) / file.size });
    }
    self.postMessage({ hash: hash.digest('hex') });
  } catch {
    self.postMessage({ error: 'Could not read the file. Try again or use the Linux command below.' });
  }
};
