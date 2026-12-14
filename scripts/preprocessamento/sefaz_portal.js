// Zabbix item: sefaz.portal.raw (Sefaz NF-e (SVRS): dados do portal)
// URL: https://www.nfe.fazenda.gov.br/portal/disponibilidade.aspx?versao=4.00
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var aut='SVRS';var t=value.slice(value.lastIndexOf('<table',value.indexOf('<td>'+aut+'</td>')));t=t.slice(0,t.indexOf('</table>'));
var th=(t.match(/<th[^>]*>[\s\S]*?<\/th>/g)||[]).map(function(x){return x.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();});
var row=t.slice(t.indexOf('<td>'+aut+'</td>'));row=row.slice(0,row.indexOf('</tr>'));var tds=row.match(/<td[^>]*>[\s\S]*?<\/td>/g)||[];
var code=0,txt=[],ok=0;for(var i=1;i<tds.length;i++){var c=tds[i];var k=/verde/.test(c)?0:(/amarel/.test(c)?2:(/vermelh/.test(c)?3:-1));if(k<0)continue;var n=th[i]||('col'+i);if(k>0){txt.push(n+': '+(k==2?'instável':'fora'));}else ok++;if(k>code)code=k;}
if(!tds.length)throw 'autorizador '+aut+' não encontrado na página';
return JSON.stringify({code:code,text:txt.length?txt.join(' | '):'Todos os serviços do '+aut+' disponíveis ('+ok+')',n:txt.length});
