// Zabbix item: status.raw[gcp] (Status oficial – Google Cloud: dados)
// URL: https://status.cloud.google.com/incidents.json
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var a=JSON.parse(value);var code=0,txt=[],other=0;a.forEach(function(i){if(i.end)return;var locs=(i.currently_affected_locations||[]).map(function(l){return l.id;}).join(',');var rel=!locs||/southamerica-east1|global|multi/i.test(locs);var sev={low:1,medium:2,high:3}[i.severity]||1;if(rel){if(sev>code)code=sev;txt.push((i.external_desc||'').slice(0,200)+' ['+i.severity+']'+(locs?' '+locs:''));}else other++;});if(other>0){if(code==0)code=1;txt.push(other+' incidente(s) em outras regiões');}return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
