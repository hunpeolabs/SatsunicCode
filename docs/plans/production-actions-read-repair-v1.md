# Production GitHub metadata read repair

Approved scope: existing human production release authorization, mapped by root coordinator on 2026-10-15. Actual issuer run 38731309131 failed with generic RELEASE_OPERATION_FAILED; HTTP cause remains unknown.

Grant actions: read only to bootstrap-qualification and production, whose existing code reads workflow jobs and proof artifacts. Preserve all other permissions, actor admin checks, exact signed artifact validation, cloud IAM, closed runtime and E2E deferral expiry. Add shared GH read wrapper emitting only fixed allowlisted phase and numeric HTTP status, never raw stderr or underlying error. No retries or fallback. Test success, HTTP error redaction, timeout/unknown and invalid phase, binary archive compatibility; run all release contracts and workflow lint. Publish exact reviewed successor then qualify once before any application deployment.

Tradeoff: repository Actions metadata becomes readable to those two existing jobs, required by their proof verification. This does not establish the original failure was HTTP 403. No application or provider resource changes.
