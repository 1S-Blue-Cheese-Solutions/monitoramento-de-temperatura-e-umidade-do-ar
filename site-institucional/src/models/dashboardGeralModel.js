var database = require("../database/config");
var { EMPRESA_VISIVEL } = require("./permissaoModel");

// Precisa ser igual ao valor usado na view vw_dashGeral_tempoFora
var LIMITE_SEM_DADOS = 120;

// Mesma regra do resto do sistema (permissaoModel): o Dono vê as empresas do cliente dele
// (e a empresa atual); o Funcionario vê só a empresa em que está cadastrado
function podeVerEmpresa(idUsuario, idEmpresa) {
  var instrucaoSql = `
    SELECT e.idEmpresa
    FROM usuario AS solicitante
      JOIN empresa AS e ON e.idEmpresa = ?
    WHERE solicitante.idUsuario = ? AND ${EMPRESA_VISIVEL};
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
