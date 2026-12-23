
<img src="https://zelthoriaismp.cloud/Launcher/assets/logo.png" alt="Logo" width="450">

# Hasta Studios Launcher

A cracked fork of helios launcher.

![Launcher Screenshot](https://zelthoriaismp.cloud/launcher2.png)

![Launcher Screenshot 2](https://zelthoriaismp.cloud/launcher1.png)

## Features

- ☕ Automatic Java validation:
  - If you have an incompatible version of Java installed, we'll install the right one for you.
  - You do not need to have Java installed to run the launcher.

- 🔒 Full account management:
  - Add multiple accounts and easily switch between them.
  - Microsoft (OAuth 2.0) and custom authentication server fully supported.
  - Offline account support (cracked)
  - Credentials are never stored and transmitted directly to Hasta Studios or Microsoft.



## NeoForge 1.21.1

The neoforge-1.21.1 branch reads the matching distribution from
Yasmic-star/launcher-files. It installs NeoForge 21.1.268 using the official,
SHA-256-pinned installer and Java 21. The installer creates the patched client
locally. The legacy distribution schema uses ForgeHosted and ForgeMod labels
for compatibility with hasta-core; the selected loader is NeoForge.

Optional visual mods are controlled by the existing mod settings UI. User
config files are preserved when defaults are installed. Managed mod files
are checked before removal.

Run the adapter tests with:
    node --test scripts/neoforge.test.cjs

To regenerate the distribution after installing the official NeoForge client
into a temporary launcher directory, install the project dependencies and run:
    node scripts/generate-neoforge.cjs <distribution-repo> <installed-neoforge-dir> <pack-instance-dir>

The distribution generator writes mod files to the destination repository.
Check mod redistribution permissions and review configs before publishing.
The server address must be verified against the actual game server.
