# Java positive algorithm programs

420 standalone Java programs cover every current `java` / `json-solve-v1` catalog tuple. Each implements an input-driven algorithm with `public static Object solve(Object data)` on default-package `public class Solution`. Copy a selected `<slug>.java` to `Solution.java` before compilation. The programs depend only on the JDK.

## Ownership and source

This lane owns this directory only under `docs/plans/dsa-correctness-fixture-completion-v1.md`. The backend lane owns the qualification harness, private fixture bank, negative programs, sealed image and execution supervisor. Public content, revision mappings, private fixture banks, runner controls and deployment files were not modified by this lane.

Edit `bodies-<chunk>.json`, then regenerate with:

```sh
python3 tests/qualification/positive-programs/java/build-programs.py
```

Never edit generated Java directly. The generator rejects duplicate bodies and unknown catalog slugs. `manifest.json` records each slug, revision, interface, public artifact hash, source path and SHA-256. All sources are `IMPLEMENTED_NOT_QUALIFIED` until backend execution supplies current proof. The generator reads public catalog metadata only; the authored algorithm bodies contain no private fixture inputs or expected outputs.

## Preparation checks

```sh
python3 tests/qualification/positive-programs/java/compile-local.py
python3 tests/qualification/positive-programs/java/audit-local.py
```

The compile script uses the local `/opt/homebrew/opt/openjdk@17/bin/javac` with `--release 17`, one source per isolated temporary directory, annotation processing disabled and a 60-second compiler timeout. It does not run Java learner code. It saves exact-byte receipts after each program and reuses unchanged successful receipts from the same reported compiler version. The latest run covers all 420 sources. Temporary compilation files are cleaned by the current script.

The audit checks catalog/manifest/source/compile bindings, exact inventory, interface shape, a bounded prohibited-API scan, deterministic regeneration in a private temporary checkout, duplicate/unknown generator rejection and Python syntax. This is not a semantic correctness or security-containment certification.

Input integers use `Number.longValue()`, strings and JSON lists/maps use the current codec contract. Decimal big integers and exact fractions are returned as strings where specified. Graph and tree identity/order, nullable fields and operation trace outputs follow the individual task contract. Programs assume schema-valid task inputs; invalid program/protocol cases belong to the backend campaign.

## Evidence boundaries

- Local compiler: OpenJDK 17.0.16, not the pinned production Temurin 17.0.18_8 image.
- Local preparation: 420/420 compiler receipts and binding audit passed.
- Sealed-image private-fixture correctness: `NOT_RUN` in this lane; backend campaign pending.
- Native JavaScript semantics, negative/invalid programs, containment, provider qualification, billing and production publication: separate gates, not proven here.
- No paid provider execution, cloud mutation, emulator reset, release or deployment was performed by this lane.

The 420 algorithm sources and their manifest are frozen for backend qualification. Fixes discovered by the campaign must regenerate sources, refresh receipts and hashes, and notify backend before resealing.
