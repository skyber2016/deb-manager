<p align="center">
  <img src="assets/logo.png" alt="Deb Manager Logo" width="128" height="128">
</p>

<h1 align="center">Deb Manager</h1>

<p align="center">
  <strong>A modern desktop application for managing .deb packages on Ubuntu/Debian</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-teal" alt="Version">
  <img src="https://img.shields.io/badge/platform-Ubuntu%20%7C%20Debian-blue" alt="Platform">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
</p>

---

## ✨ Features

- 📦 **Browse Installed Packages** — View all installed `.deb` packages with name, version, and description
- 📥 **Install .deb Files** — Import and install `.deb` packages via file picker or drag-and-drop
- 🗑️ **Uninstall Packages** — Remove any installed package with one click
- 🔄 **Update Packages** — Upgrade packages by importing a newer `.deb` version
- 🔍 **Search & Filter** — Quickly find packages by name
- 🔐 **Secure Root Access** — Uses `pkexec` for native password prompt (no terminal needed)
- 📂 **Open With Support** — Right-click any `.deb` file → "Open With Deb Manager"

## 📸 Screenshots

> Screenshots will be added after the first stable release.

## 🚀 Quick Install

**One-line install via curl:**

```bash
curl -fsSL https://raw.githubusercontent.com/skyber2016/deb-manager/main/install.sh | bash
```

**Or via wget:**

```bash
wget -qO- https://raw.githubusercontent.com/skyber2016/deb-manager/main/install.sh | bash
```

## 🗑️ Uninstall

```bash
curl -fsSL https://raw.githubusercontent.com/skyber2016/deb-manager/main/uninstall.sh | bash
```

## 🛠️ Build from Source

### Prerequisites

- Node.js 18+
- npm or yarn
- Ubuntu/Debian Linux

### Steps

```bash
# Clone the repository
git clone https://github.com/skyber2016/deb-manager.git
cd deb-manager

# Install dependencies
npm install

# Run in development mode
npm run electron:dev

# Build for production
npm run electron:build
```

## 📋 System Requirements

| Requirement | Minimum |
|-------------|---------|
| OS | Ubuntu 20.04+ / Debian 11+ |
| Node.js | 18.0+ |
| RAM | 512 MB |
| Disk | 200 MB |

## 🏗️ Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | Angular 17 |
| Backend | Electron 28 |
| IPC | contextBridge (secure) |
| Package Ops | dpkg-query, apt |
| Root Access | pkexec (polkit) |

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

## 👤 Author

**skyber2016**

---

<p align="center">
  Made with ❤️ for the Ubuntu community
</p>
