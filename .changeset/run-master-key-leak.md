---
"hushenv": patch
---

`hushenv run` no longer passes `HUSHENV_MASTER_KEY` to the command it starts.

With the key supplied through the environment (CI, containers), the child
process inherited it along with the resolved secrets. An app that logged or
reported its environment would leak the key that decrypts the whole vault. The
child now receives the resolved values only.

If the command you run calls `hushenv` again, that nested call no longer sees
the key in this mode. Keychain-based setups are unaffected.
