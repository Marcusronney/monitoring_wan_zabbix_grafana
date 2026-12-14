// Zabbix item: status.raw[aws] (Status oficial – AWS: dados)
// URL: https://health.aws.amazon.com/public/currentevents
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var a=JSON.parse(value.replace(/^\uFEFF/,''));var code=0,txt=[],other=0;a.forEach(function(e){var s=e.service||'';var r=e.region_name||'';var rel=/sa-east-1|global/i.test(s)||/S[aã]o Paulo|Global/i.test(r);var st=parseInt(e.status,10)||1;if(rel){var k=st>=3?3:(st==2?2:1);if(k>code)code=k;txt.push((e.service_name||s)+' – '+r+': '+(e.summary||''));}else other++;});if(other>0){if(code==0)code=1;txt.push(other+' evento(s) em outras regiões (fora de São Paulo)');}return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
