#!/usr/bin/env bash
set -euo pipefail

APP_NAME="deb-manager"
APP_DISPLAY_NAME="Deb Manager"
VERSION="1.0.0"
GITHUB_REPO="skyber2016/deb-manager"
INSTALL_DIR="/opt/${APP_NAME}"
DESKTOP_FILE="/usr/share/applications/${APP_NAME}.desktop"
BIN_LINK="/usr/local/bin/${APP_NAME}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_banner() {
    echo -e "${CYAN}"
    echo "╔══════════════════════════════════════╗"
    echo "║        Deb Manager Installer         ║"
    echo "║              v${VERSION}               ║"
    echo "╚══════════════════════════════════════╝"
    echo -e "${NC}"
}

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

check_os() {
    if [[ ! -f /etc/debian_version ]]; then
        log_error "This installer only supports Ubuntu/Debian systems."
        exit 1
    fi
    log_info "Detected Debian-based system: $(cat /etc/os-release | grep PRETTY_NAME | cut -d= -f2 | tr -d '"')"
}

check_dependencies() {
    local missing=()
    for cmd in dpkg apt pkexec; do
        if ! command -v "$cmd" &>/dev/null; then
            missing+=("$cmd")
        fi
    done

    if [[ ${#missing[@]} -gt 0 ]]; then
        log_error "Missing dependencies: ${missing[*]}"
        log_error "Please install them before continuing."
        exit 1
    fi
    log_info "All dependencies satisfied."
}

detect_arch() {
    local arch
    arch=$(uname -m)
    case "$arch" in
        x86_64)  echo "amd64" ;;
        aarch64) echo "arm64" ;;
        armv7l)  echo "armhf" ;;
        *)
            log_error "Unsupported architecture: $arch"
            exit 1
            ;;
    esac
}

download_and_install() {
    local arch
    arch=$(detect_arch)
    local deb_file="${APP_NAME}_${VERSION}_${arch}.deb"
    local download_url="https://github.com/${GITHUB_REPO}/releases/download/v${VERSION}/${deb_file}"
    local tmp_dir
    tmp_dir=$(mktemp -d)

    log_info "Architecture: ${arch}"
    log_info "Downloading ${APP_DISPLAY_NAME} v${VERSION}..."

    if command -v curl &>/dev/null; then
        curl -fSL -o "${tmp_dir}/${deb_file}" "$download_url" 2>&1
    elif command -v wget &>/dev/null; then
        wget -q --show-progress -O "${tmp_dir}/${deb_file}" "$download_url"
    else
        log_error "Neither curl nor wget found. Please install one of them."
        rm -rf "$tmp_dir"
        exit 1
    fi

    if [[ ! -f "${tmp_dir}/${deb_file}" ]]; then
        log_error "Download failed. Please check your internet connection."
        rm -rf "$tmp_dir"
        exit 1
    fi

    log_info "Installing ${APP_DISPLAY_NAME}..."
    sudo dpkg -i "${tmp_dir}/${deb_file}" 2>/dev/null || true
    sudo apt install -f -y 2>/dev/null

    rm -rf "$tmp_dir"
    log_info "Temporary files cleaned up."
}

register_mime_type() {
    local mime_file="/usr/share/mime/packages/${APP_NAME}.xml"

    if [[ -d /usr/share/mime/packages ]]; then
        sudo tee "$mime_file" > /dev/null <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="application/vnd.debian.binary-package">
    <comment>Debian Package</comment>
    <glob pattern="*.deb"/>
  </mime-type>
</mime-info>
EOF
        sudo update-mime-database /usr/share/mime 2>/dev/null || true
        log_info "MIME type registered for .deb files."
    fi
}

verify_installation() {
    if command -v "$APP_NAME" &>/dev/null || [[ -d "$INSTALL_DIR" ]]; then
        echo ""
        echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
        echo -e "${GREEN}║   ✅ Installation Successful!        ║${NC}"
        echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
        echo ""
        log_info "Run '${APP_NAME}' from the terminal or find it in your application menu."
        log_info "You can also right-click .deb files → Open With → ${APP_DISPLAY_NAME}"
    else
        log_warn "Installation may have completed but could not verify."
        log_warn "Try running '${APP_NAME}' to check."
    fi
}

main() {
    print_banner
    check_os
    check_dependencies
    download_and_install
    register_mime_type
    verify_installation
}

main "$@"
