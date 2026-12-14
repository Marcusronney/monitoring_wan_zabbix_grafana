// Zabbix item: status.raw[azure] (Status oficial – Microsoft Azure: dados)
// URL: https://azure.status.microsoft/en-us/status/feed/
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var items=value.match(/<item>[\s\S]*?<\/item>/g)||[];var code=0,txt=[];items.forEach(function(it){var t=((it.match(/<title>([\s\S]*?)<\/title>/)||[])[1]||'').replace(/<!\[CDATA\[|\]\]>/g,'');var d=(it.match(/<description>([\s\S]*?)<\/description>/)||[])[1]||'';var rel=/Brazil|Global|All regions|Multiple regions/i.test(t+' '+d);var k=rel?2:1;if(k>code)code=k;txt.push(t);});return JSON.stringify({code:code,text:(txt.length?txt.join(' | '):'Operacional').slice(0,1500),n:txt.length});
