var database = require("../database/config");

// Precisa ser igual ao valor usado na view vw_dashGeral_tempoFora
var LIMITE_SEM_DADOS = 120;

// As consultas ficam nas views de banco-de-dados/ModelagemFisica-BCSolutions.sql
function buscarLocal(idEmpresa) {
  var instrucaoSql = `
    SELECT fkEmpresa AS idEmpresa, nomeFantasia, logradouro, numero, bairro, cidade, estado
    FROM vw_dashGeral_local
    WHERE fkEmpresa = ${idEmpresa};
  `;
  return database.executar(instrucaoSql);
}

function listarCamaras(idEmpresa) {
  var instrucaoSql = `
    SELECT idAmbienteProcesso, nomePrincipal, nomeAuxiliar,
      temperaturaMin, temperaturaMax, umidadeMin, umidadeMax
    FROM vw_dashGeral_camaras
    WHERE fkEmpresa = ${idEmpresa}
    ORDER BY nomePrincipal;
  `;
  return database.executar(instrucaoSql);
}

function listarSensores(idEmpresa) {
  var instrucaoSql = `
    SELECT idSensorAmbiente, fkAmbienteProcesso, sensorTemperatura, sensorUmidade,
      horaLeitura, segundosDesdeLeitura, minutosForaAgora
    FROM vw_dashGeral_sensores
    WHERE fkEmpresa = ${idEmpresa}
    ORDER BY idSensorAmbiente;
  `;
  return database.executar(instrucaoSql);
}

function tempoForaPorSensor(idEmpresa) {
  var instrucaoSql = `
    SELECT idSensorAmbiente, minutosForaHoje, minutosForaOntem
    FROM vw_dashGeral_tempoFora
    WHERE fkEmpresa = ${idEmpresa};
  `;
  return database.executar(instrucaoSql);
}

module.exports = { LIMITE_SEM_DADOS, buscarLocal, listarCamaras, listarSensores, tempoForaPorSensor };
