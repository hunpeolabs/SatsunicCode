"use strict";
const { Writable } = require("node:stream");
const engine = require("tar-engine");

/** Preserve node-gyp's Node writable API; parsing stays in patched tar 8.
 * Completion includes extraction, not only ingestion. Backpressure and abort
 * propagate to the engine through the Web Stream writer.
 */
function extract(options = {}, files) {
  if (options.file || options.input) return engine.extract(options, files);
  if (options.sync) throw new TypeError("Streaming extraction is asynchronous");
  let controller;
  const { readable, writable } = new TransformStream({
    start(value) {
      controller = value;
    },
  });
  const writer = writable.getWriter();
  const extraction = engine.extract({ ...options, input: readable }, files);
  const destination = new Writable({
    write(chunk, _encoding, callback) {
      writer.write(chunk).then(
        () => callback(),
        () => {
          // tar may stop at its EOF marker before the input's padding ends.
          // Only successful extraction can turn that early close into success.
          extraction.then(() => callback(), callback);
        },
      );
    },
    final(callback) {
      writer
        .close()
        .catch(() => extraction)
        .then(() => extraction)
        .then(() => callback(), callback);
    },
    destroy(error, callback) {
      controller.error(error || new Error("TAR_STREAM_CLOSED"));
      // Stop pending writes and wait for tar's outstanding filesystem work so
      // callers can safely clean up as soon as the Node stream closes.
      Promise.allSettled([writer.abort(error), extraction]).then(() =>
        callback(error),
      );
    },
  });
  extraction.catch((error) => destination.destroy(error));
  return destination;
}

module.exports = { ...engine, extract, x: extract };
