---
"hushenv": patch
---

Require `cross-spawn` 7.1.1 or later, which fixes three command and argument
injection issues on Windows in the library `hushenv run` uses to start your
command (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f).

Fresh installs already resolved to a fixed version; this raises the minimum so
existing installs pick it up on upgrade. macOS and Linux were not affected.
