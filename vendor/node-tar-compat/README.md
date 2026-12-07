# Node tar compatibility

The CLI's node-gyp dependency calls `tar.extract(options)` as a Node writable
stream. Tar 8 requires explicit input and uses Web Streams. This adapter preserves
that consumed entry point and waits for tar 8.1.4 extraction before reporting
completion. File and explicit-input extraction delegate directly; parsing and
path containment remain the upstream engine's responsibility. No tar 7 parser is
bundled. Other exports retain the tar 8 API.

The release dependency harness checks actual node-gyp resolution, file and stream
extraction, filtering, extraction failure, cancellation and symlink safety.
The standalone Functions override remains upstream tar; its current dependency
tree contains no tar.
