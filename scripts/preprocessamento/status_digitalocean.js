// Zabbix item: status.raw[digitalocean] (Status oficial – DigitalOcean: dados)
// URL: https://status.digitalocean.com/api/v2/summary.json
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var j=JSON.parse(value);var code={none:0,minor:1,major:2,critical:3,maintenance:1}[j.status.indicator];if(code===undefined)code=0;var txt=[];(j.incidents||[]).forEach(function(i){var k={none:0,minor:1,major:2,critical:3,maintenance:1}[i.impact]||0;if(k>code)code=k;txt.push(i.name+' ['+i.impact+']');});(j.scheduled_maintenances||[]).forEach(function(m){if(m.status==='in_progress'){if(code<1)code=1;txt.push('Manutenção: '+m.name);}});return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
