// Zabbix item: status.raw[ixbr_inc] (Status oficial – IX.br – incidentes: dados)
// URL: https://status.ix.br/api/v1/incidents?per_page=30&sort=id&order=desc
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var j=JSON.parse(value);var code=0,txt=[];(j.data||[]).forEach(function(i){if(i.visible===0||i.status>=4)return;var main=/S[aã]o Paulo|Rio de Janeiro|SP|RJ/.test(i.name);var k=main?2:1;if(k>code)code=k;txt.push(i.name+' ('+(i.human_status||i.status)+')');});return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
