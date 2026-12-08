#!/bin/bash
# cPanel forwarder target for hello@seyloragems.com: "Pipe to a Program" -> seylora-app/bin/mail-in.sh
D="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$D/../logs"
exec /usr/bin/node "$D/mail-in.cjs" 2>>"$D/../logs/mail-in.log"
