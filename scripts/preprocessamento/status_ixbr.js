// Zabbix item: status.raw[ixbr] (Status oficial – IX.br (PTTs): dados)
// URL: https://status.ix.br/api/v1/components?per_page=200
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var j=JSON.parse(value);var code=0,txt=[];(j.data||[]).forEach(function(c){if(!c.enabled||c.status==1)return;var main=/S[aã]o Paulo|Rio de Janeiro/i.test(c.name);var k={2:2,3:3,4:3}[c.status]||1;if(!main)k=1;if(k>code)code=k;txt.push(c.name+': '+c.status_name);});return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
