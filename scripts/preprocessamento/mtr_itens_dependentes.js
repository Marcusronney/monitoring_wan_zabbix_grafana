// Template MTR – pré-processamento dos itens dependentes de mtr_json.sh[...]

// ===== mtr.destination.avg – MTR: latência média no destino =====
var data = JSON.parse(value);
var hubs = data.report.hubs;
var last = hubs[hubs.length - 1];

return Number(last.Avg);

// ===== mtr.destination.best – MTR: melhor latência no destino =====
var data = JSON.parse(value);
var hubs = data.report.hubs;
var last = hubs[hubs.length - 1];

return Number(last.Best);

// ===== mtr.destination.host – MTR: endereço do destino identificado =====
var data = JSON.parse(value);
var hubs = data.report.hubs;
var last = hubs[hubs.length - 1];

return String(last.host);

// ===== mtr.destination.loss – MTR: perda no destino =====
var data = JSON.parse(value);

if (
    !data.report ||
    !data.report.hubs ||
    data.report.hubs.length === 0
) {
    throw "Relatório MTR sem saltos";
}

var last = data.report.hubs[data.report.hubs.length - 1];

return Number(last["Loss%"]);

// ===== mtr.destination.stdev – MTR: variação de latência no destino =====
var data = JSON.parse(value);
var hubs = data.report.hubs;
var last = hubs[hubs.length - 1];

return Number(last.StDev);

// ===== mtr.destination.worst – MTR: pior latência no destino =====
var data = JSON.parse(value);
var hubs = data.report.hubs;
var last = hubs[hubs.length - 1];

return Number(last.Wrst);

// ===== mtr.hop.firstpersistentloss – MTR: primeiro salto com perda persistente =====
var data = JSON.parse(value);
var hubs = data.report.hubs;

if (!hubs || hubs.length === 0) {
    return "Sem saltos";
}

for (var i = 0; i < hubs.length; i++) {
    var currentLoss = Number(hubs[i]["Loss%"]);

    if (isNaN(currentLoss) || currentLoss <= 0) {
        continue;
    }

    var persistent = true;

    for (var j = i + 1; j < hubs.length; j++) {
        var nextLoss = Number(hubs[j]["Loss%"]);

        if (isNaN(nextLoss) || nextLoss < currentLoss) {
            persistent = false;
            break;
        }
    }

    if (persistent) {
        return hubs[i].count + " - " +
            hubs[i].host + " - " +
            currentLoss + "%";
    }
}

return "Nenhuma perda persistente";

// ===== mtr.hops – MTR: quantidade de saltos =====
var data = JSON.parse(value);

return data.report.hubs.length;
