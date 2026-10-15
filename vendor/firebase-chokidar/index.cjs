// Firebase CLI watches literal files/directories, but its ignore list uses globs.
// Preserve those filters without the vulnerable Chokidar3/braces dependency.
const native = require("chokidar-native");
const picomatch = require("picomatch");
function ignoredFilter(value) {
  if (value === undefined) return undefined;
  const values = Array.isArray(value) ? value : [value];
  const checks = values.map((item) => {
    if (typeof item === "function") return item;
    if (item instanceof RegExp)
      return (file) => {
        const previous = item.lastIndex;
        item.lastIndex = 0;
        try {
          return item.test(file);
        } finally {
          item.lastIndex = previous;
        }
      };
    if (typeof item !== "string")
      throw new TypeError("Unsupported watcher ignore filter");
    const pattern = item.replaceAll("\\", "/");
    const matches = picomatch(pattern, { dot: true });
    return (file) => {
      const normalized = file.replaceAll("\\", "/");
      return matches(normalized) || normalized.startsWith(`${pattern}/`);
    };
  });
  return (file, stats) => checks.some((check) => check(file, stats));
}
class FSWatcher extends native.FSWatcher {
  constructor(options = {}) {
    super({ ...options, ignored: ignoredFilter(options.ignored) });
  }
}
function watch(paths, options) {
  return new FSWatcher(options).add(paths);
}
const api = { FSWatcher, watch };
module.exports = { ...native, ...api, default: api };
