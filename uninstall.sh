#!/usr/bin/env bash
set -euo pipefail

APP_NAME="deb-manager"
APP_DISPLAY_NAME="Deb Manager"
INSTALL_DIR="/opt/${APP_NAME}"
DESKTOP_FILE="/usr/share/applications/${APP_NAME}.desktop"
BIN_LINK="/usr/local/bin/${APP_NAME}"
MIME_FILE="/usr/share/mime/packages/${APP_NAME}.xml"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_banner() {
    echo -e "${RED}"
    echo "╔══════════════════════════════════════╗"
    echo "║       Deb Manager Uninstaller        ║"
    echo "╚══════════════════════════════════════╝"
    echo -e "${NC}"
}

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }

confirm_uninstall() {
    echo -e "${YELLOW}This will completely remove ${APP_DISPLAY_NAME} from your system.${NC}"
    echo ""
    read -rp "Are you sure? (y/N): " confirm
    if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
        echo "Uninstall cancelled."
        exit 0
    fi
    echo ""
}

remove_package() {
    if dpkg -l | grep -q "$APP_NAME" 2>/dev/null; then
        log_info "Removing ${APP_DISPLAY_NAME} package..."
        sudo apt remove -y "$APP_NAME" 2>/dev/null || true
        sudo apt autoremove -y 2>/dev/null || true
    else
        log_warn "Package not found via dpkg, performing manual cleanup..."
    fi
}

remove_files() {
    local removed=0

    if [[ -d "$INSTALL_DIR" ]]; then
        log_info "Removing installation directory: ${INSTALL_DIR}"
        sudo rm -rf "$INSTALL_DIR"
        ((removed++))
    fi

    if [[ -f "$DESKTOP_FILE" ]]; then
        log_info "Removing desktop entry: ${DESKTOP_FILE}"
        sudo rm -f "$DESKTOP_FILE"
        ((removed++))
    fi

    if [[ -L "$BIN_LINK" || -f "$BIN_LINK" ]]; then
        log_info "Removing binary link: ${BIN_LINK}"
        sudo rm -f "$BIN_LINK"
        ((removed++))
    fi

    if [[ -f "$MIME_FILE" ]]; then
        log_info "Removing MIME type definition: ${MIME_FILE}"
        sudo rm -f "$MIME_FILE"
        sudo update-mime-database /usr/share/mime 2>/dev/null || true
        ((removed++))
    fi

    if [[ $removed -eq 0 ]]; then
        log_warn "No files found to remove. ${APP_DISPLAY_NAME} may not be installed."
    fi
}

cleanup_user_data() {
    local config_dir="$HOME/.config/${APP_NAME}"
    if [[ -d "$config_dir" ]]; then
        read -rp "Remove user configuration at ${config_dir}? (y/N): " confirm
        if [[ "$confirm" == "y" || "$confirm" == "Y" ]]; then
            rm -rf "$config_dir"
            log_info "User configuration removed."
        else
            log_info "User configuration preserved."
        fi
    fi
}

main() {
    print_banner
    confirm_uninstall
    remove_package
    remove_files
    cleanup_user_data

    echo ""
    echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║   ✅ Uninstall Complete!              ║${NC}"
    echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
    echo ""
    log_info "${APP_DISPLAY_NAME} has been removed from your system."
}

main "$@"
