# Changelog

All notable changes to Deb Manager will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-03-18

### Added

- 📦 Browse and search installed `.deb` packages via `dpkg-query`
- 📥 Install `.deb` files via file picker with native password prompt (`pkexec`)
- 🖱️ Drag-and-drop support for `.deb` file installation
- 🗑️ Uninstall packages with `apt remove` and root elevation
- 🔄 Update packages by importing a newer `.deb` version
- 🔍 Real-time search and filter for the package list
- 📂 "Open With" support — associate `.deb` files with Deb Manager
- 🎨 Dark theme with teal accent, modern desktop UI
- 🔐 Secure IPC via `contextBridge` with `contextIsolation: true`
- 🏗️ One-line install/uninstall scripts (`install.sh` / `uninstall.sh`)
- 📄 Landing page and project documentation
