#!/bin/sh
set -eu

version=3.2.1
checksum=b5568283e688df7f08a29e40d467a0203e49d61217ea4b74a7941f745f1cca1c
asset="vibe-acp-linux-aarch64-$version.tar.gz"
termux_prefix=${PREFIX:-/data/data/com.termux/files/usr}

fail() {
  printf '%s\n' "$*" >&2
  exit 1
}

[ "$#" -le 1 ] || fail "Usage: sh scripts/install-termux-runtime.sh [absolute-install-directory]"
[ "$(uname -m)" = aarch64 ] && [ -x "$termux_prefix/bin/pkg" ] ||
  fail "Run this installer from ARM64 Termux."
[ -x "$termux_prefix/glibc/lib/ld-linux-aarch64.so.1" ] ||
  fail "Install Termux glibc with: pkg install glibc-repo && pkg install glibc"
for tool in curl sha256sum tar; do
  command -v "$tool" >/dev/null || fail "Required command missing: $tool"
done

destination=${1:-"${XDG_DATA_HOME:-$HOME/.local/share}/opencode-vibe-termux/$version"}
case "$destination" in
  /*) ;;
  *) fail "Use an absolute install directory." ;;
esac
destination=${destination%/}
[ -n "$destination" ] || fail "Use a dedicated install directory."
if [ -e "$destination" ] || [ -L "$destination" ]; then
  fail "Install directory already exists: $destination"
fi

parent=$(dirname "$destination")
mkdir -p -- "$parent"
stage=$(mktemp -d "$parent/.vibe-stage.XXXXXX")
trap 'rm -rf -- "$stage"' EXIT
trap 'exit 1' HUP INT TERM
mkdir "$stage/install" "$stage/install/runtime"
curl --fail --location --silent --show-error --retry 2 \
  --output "$stage/$asset" \
  "https://github.com/mistralai/mistral-vibe/releases/download/v$version/$asset"
printf '%s  %s\n' "$checksum" "$stage/$asset" | sha256sum -c -
tar -xzf "$stage/$asset" -C "$stage/install/runtime"

{
  printf '#!%s/bin/sh\n' "$termux_prefix"
  cat <<'LAUNCHER'
set -eu
directory=$(dirname -- "$(realpath -- "$0")")
termux_prefix=${PREFIX:-/data/data/com.termux/files/usr}
glibc_lib="$termux_prefix/glibc/lib"
unset LD_PRELOAD LD_LIBRARY_PATH
export BROWSER=${BROWSER:-termux-open-url}
if [ "${1:-}" = --setup ]; then
  # The setup flow execs Vibe's bundled CLI, which also expects /lib/ld-linux-aarch64.so.1.
  command -v proot >/dev/null || { printf '%s\n' 'Install PRoot with: pkg install proot' >&2; exit 1; }
  exec proot --kill-on-exit -b "$glibc_lib:/lib" "$directory/runtime/vibe-acp" "$@"
fi
exec "$glibc_lib/ld-linux-aarch64.so.1" --library-path "$glibc_lib" "$directory/runtime/vibe-acp" "$@"
LAUNCHER
} > "$stage/install/vibe-acp"
chmod 700 "$stage/install/vibe-acp"
reported=$("$stage/install/vibe-acp" --version)
[ "$reported" = "vibe-acp $version" ] || fail "Unexpected runtime version: $reported"

# A concurrent installer must leave the installation it found in place.
mv -nT -- "$stage/install" "$destination"
[ ! -d "$stage/install" ] || fail "Install directory was created during setup: $destination"
printf 'Installed %s\nRuntime path: %s/vibe-acp\n' "$reported" "$destination"
