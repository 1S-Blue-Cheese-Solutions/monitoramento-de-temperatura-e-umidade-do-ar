var database = require("../database/config");

// LEFT JOIN no endereço para mostrar também a empresa criada no cadastro, que ainda não tem endereço.
function listar(idCliente, idEmpresa) {
  var instrucaoSql = `
    SELECT e.idEmpresa, e.nomeFantasia, e.cnpj,
      en.idEndereco, en.logradouro, en.numero, en.bairro, en.cidade, en.estado, en.cep,
      a.idAmbienteProcesso, a.nomePrincipal, a.nomeAuxiliar, a.descricao,
      a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax
    FROM empresa AS e
      LEFT JOIN endereco AS en ON en.fkEmpresa = e.idEmpresa
      LEFT JOIN ambienteProcesso AS a ON a.fkEndereco = en.idEndereco
    WHERE e.fkCliente = ? AND (? IS NULL OR e.idEmpresa = ?)
    ORDER BY e.nomeFantasia, en.idEndereco, a.idAmbienteProcesso;
  `;
  return database.executar(instrucaoSql, [idCliente, idEmpresa, idEmpresa]);
}

// Insere a empresa e depois o endereço dela; devolve os dois ids
async function cadastrarEmpresa(idCliente, e, en) {
  var sqlEmpresa = `
    INSERT INTO empresa (nomeFantasia, cnpj, fkCliente)
    VALUES (?, ?, ?);
  `;
  var resultadoEmpresa = await database.executar(sqlEmpresa, [e.nomeFantasia, e.cnpj, idCliente]);
  var idEmpresa = resultadoEmpresa.insertId;

  var resultadoEndereco = await cadastrarEndereco(idEmpresa, en);

  return { idEmpresa: idEmpresa, idEndereco: resultadoEndereco.insertId };
}

function editarEmpresa(idEmpresa, e) {
  var instrucaoSql = `
    UPDATE empresa SET nomeFantasia = ?, cnpj = ?
    WHERE idEmpresa = ?;
  `;
  return database.executar(instrucaoSql, [e.nomeFantasia, e.cnpj, idEmpresa]);
}

function cadastrarEndereco(idEmpresa, en) {
  var instrucaoSql = `
    INSERT INTO endereco (logradouro, numero, bairro, cidade, estado, cep, fkEmpresa)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `;
  return database.executar(instrucaoSql, [en.logradouro, en.numero ?? null, en.bairro, en.cidade, en.estado, en.cep, idEmpresa]);
}

function editarEndereco(idEndereco, en) {
  var instrucaoSql = `
    UPDATE endereco SET logradouro = ?, numero = ?, bairro = ?, cidade = ?, estado = ?, cep = ?
    WHERE idEndereco = ?;
  `;
  return database.executar(instrucaoSql, [en.logradouro, en.numero ?? null, en.bairro, en.cidade, en.estado, en.cep, idEndereco]);
}

function cadastrarAmbiente(idEndereco, a) {
  var instrucaoSql = `
    INSERT INTO ambienteProcesso (nomePrincipal, nomeAuxiliar, descricao, temperaturaMin, temperaturaMax, umidadeMin, umidadeMax, fkEndereco)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?);
  `;
  return database.executar(instrucaoSql, [
    a.nomePrincipal, a.nomeAuxiliar ?? null, a.descricao ?? null,
    a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax, idEndereco
  ]);
}

function editarAmbiente(idAmbiente, a) {
  var instrucaoSql = `
    UPDATE ambienteProcesso SET nomePrincipal = ?, nomeAuxiliar = ?, descricao = ?,
      temperaturaMin = ?, temperaturaMax = ?, umidadeMin = ?, umidadeMax = ?
    WHERE idAmbienteProcesso = ?;
  `;
  return database.executar(instrucaoSql, [
    a.nomePrincipal, a.nomeAuxiliar ?? null, a.descricao ?? null,
    a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax, idAmbiente
  ]);
}

module.exports = {
  listar, cadastrarEmpresa, editarEmpresa, cadastrarEndereco, editarEndereco, cadastrarAmbiente, editarAmbiente
};
