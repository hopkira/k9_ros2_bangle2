#!/bin/bash
set -eo pipefail
role=$1
case "$role" in jetson|pi) ;; *) exit 2;; esac
unit=k9-controller-launch
running() {
  local rc=0
  pgrep -u "$USER" -f "([ /])ros2 launch k9_system_pkg k9\.launch\.py( .* platform:=| platform:=)($role|all)( |$)" >/dev/null || rc=$?
  if ((rc > 1)); then exit "$rc"; fi
  return "$rc"
}
case "$2" in
 status) if running; then echo up; else echo down; fi ;;
 start)
   if ! running; then
     systemd-run --user --unit="$unit" --collect --property=KillSignal=SIGINT -- \
       /bin/bash -ic "exec ros2 launch k9_system_pkg k9.launch.py platform:=$role"
     for ((i=0;i<20;i++)); do running && exit 0; sleep .25; done
     exit 1
   fi ;;
 check-off) sudo -n -l /usr/sbin/shutdown now >/dev/null ;;
 off) systemd-run --user --on-active=3s --collect -- /usr/bin/sudo -n /usr/sbin/shutdown now ;;
 *) exit 2 ;;
esac
