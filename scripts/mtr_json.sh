#!/bin/bash
# Zabbix external check: mtr_json.sh["<destino>","<ciclos>"]
# Local: /usr/lib/zabbix/externalscripts/mtr_json.sh  (chmod 755, dono zabbix)
# Requer: apt install mtr-tiny   (o mtr precisa de cap_net_raw: setcap cap_net_raw+ep /usr/bin/mtr-packet)
# Saída: JSON do mtr (report.hubs[]) – o template extrai Best/Avg/Wrst/StDev/Loss%/host/count.
# Versão de referência compatível com o template; confira o arquivo real no servidor Zabbix.
TARGET="$1"; CYCLES="${2:-5}"
[ -z "$TARGET" ] && { echo '{"error":"sem destino"}'; exit 1; }
exec /usr/bin/mtr -n -j -c "$CYCLES" "$TARGET" 2>/dev/null
