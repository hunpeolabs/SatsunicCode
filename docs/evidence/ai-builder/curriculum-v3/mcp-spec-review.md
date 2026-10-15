# MCP protocol review — cycle 4 correction

Observed gap: the local server initially accepted only an exact client-proposed protocol version. The official [MCP lifecycle, 2025-06-18](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle) requires a server to respond with a version it supports when the requested version differs; an incompatible client should disconnect. Checked 2026-10-13.

Correction: validate the initialization version format, clientInfo and capabilities; respond with the pinned supported version `2025-06-18`; keep the initialized-notification boundary. A real stdio test sends malformed initialization, then a well-formed synthetic future version and verifies negotiation/discovery. This does not claim future-client support or observed native Claude/Codex behavior.

Impact: only the downloadable MCP server, its test, workshop README and generated archive. Roadmap/capstone UI code is unchanged. Rebuild the candidate, verify all extracted tests, and rerun all three engines' exact-download checks. Retain the full 85-pass UI proof only after checking identical compiled UI assets and code hashes; do not pretend the full suite reran after this packaging-only correction.
