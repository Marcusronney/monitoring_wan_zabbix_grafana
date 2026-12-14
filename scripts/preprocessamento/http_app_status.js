// Zabbix item: http.app.status (Aplicação HTTPS: código de resposta)
// URL: https://{HOST.CONN}/
// Pré-processamento JavaScript: recebe "value" (corpo HTTP) e retorna o valor do item.

var m=value.match(/HTTP\/[0-9.]+ ([0-9]{3})/g);if(!m)throw 'sem resposta HTTP';var l=m[m.length-1];return l.split(' ')[1];
