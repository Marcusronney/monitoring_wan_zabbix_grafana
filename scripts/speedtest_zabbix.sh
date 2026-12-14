#!/bin/bash
# Envia o resultado do Speedtest (Ookla CLI) para o item trapper "speedtestX"
# do host Zabbix informado (template "Template - SpeedTest").
# Requer: speedtest (Ookla CLI oficial) e zabbix_sender.
# Cron sugerido (a cada hora):  17 * * * *  /usr/local/bin/speedtest_zabbix.sh Speed_test
#                               47 * * * *  /usr/local/bin/speedtest_zabbix.sh Speed_test_Frionline <ip-origem>
# Para medir um link específico, rode numa máquina/rota que saia por ele
# ou use --ip=<IP de origem> (o 2º parâmetro), com rota por política no firewall.
# Versão de referência; confira o script/cron real na máquina que executa o teste.
ZBX_SERVER="192.168.0.40"
HOST="${1:-Speed_test}"
SRC="${2:-}"
OPTS="--accept-license --accept-gdpr -f json"
[ -n "$SRC" ] && OPTS="$OPTS --ip=$SRC"
RESULT=$(speedtest $OPTS 2>/dev/null)
[ -z "$RESULT" ] && exit 1
zabbix_sender -z "$ZBX_SERVER" -s "$HOST" -k speedtestX -o "$RESULT"
