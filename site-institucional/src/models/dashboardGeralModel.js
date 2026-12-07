var database = require("../database/config");

// Precisa ser igual ao valor usado na view vw_dashGeral_tempoFora
var LIMITE_SEM_DADOS = 120;

// Mesma regra da edição de usuários: empresa do mesmo cliente ou a própria empresa do usuário
function podeVerEmpresa(idUsuario, idEmpresa) {
  var instrucaoSql = `
    SELECT e.idEmpresa
    FROM usuario AS u
      JOIN empresa AS e ON e.idEmpresa = ?
        AND (e.fkCliente = u.fkCliente OR e.idEmpresa = u.fkEmpresa)
    WHERE u.idUsuario = ?;
  `;
  return database.executar(instrucaoSql, [idEmpresa, idUsuario]);
}

// As consultas ficam nas views de banco-de-dados/ModelagemFisica-BCSolutions.sql
function buscarLocal(idEmpresa) {
  var instrucaoSql = `
    SELECT fkEmpresa AS idEmpresa, nomeFantasia, logradouro, numero, bairro, cidade, estado
    FROM vw_dashGeral_local
    WHERE fkEmpresa = ?;
  `;
  return database.executar(instrucaoSql, [idEmpresa]);
}

function listarCamaras(idEmpresa) {
  var instrucaoSql = `
    SELECT idAmbienteProcesso, nomePrincipal, nomeAuxiliar,
      temperaturaMin, temperaturaMax, umidadeMin, umidadeMax
    FROM vw_dashGeral_camaras
    WHERE fkEmpresa = ?
    ORDER BY nomePrincipal;
  `;
  return database.executar(instrucaoSql, [idEmpresa]);
}

function listarSensores(idEmpresa) {
  var instrucaoSql = `
    SELECT idSensorAmbiente, fkAmbienteProcesso, sensorTemperatura, sensorUmidade,
      horaLeitura, segundosDesdeLeitura, minutosForaAgora
    FROM vw_dashGeral_sensores
    WHERE fkEmpresa = ?
    ORDER BY idSensorAmbiente;
  `;
  return database.executar(instrucaoSql, [idEmpresa]);
}

function tempoForaPorSensor(idEmpresa) {
  var instrucaoSql = `
    SELECT idSensorAmbiente, minutosForaHoje, minutosForaOntem
    FROM vw_dashGeral_tempoFora
    WHERE fkEmpresa = ?;
  `;
  return database.executar(instrucaoSql, [idEmpresa]);
}

module.exports = { LIMITE_SEM_DADOS, podeVerEmpresa, buscarLocal, listarCamaras, listarSensores, tempoForaPorSensor };
