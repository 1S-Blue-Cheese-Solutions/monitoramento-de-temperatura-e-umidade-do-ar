var database = require("../database/config");
var { EMPRESA_VISIVEL } = require("./permissaoModel");

// O execute do mysql2 não aceita undefined: campo que não veio vira null
function valor(campo) {
  return campo === undefined ? null : campo;
}

// Empresas que o usuário logado pode ver (Dono: as do cliente; Funcionario: só a dele).
// LEFT JOIN no endereço para mostrar também a empresa criada no cadastro, que ainda não tem endereço.
function listar(idUsuario) {
  var instrucaoSql = `
    SELECT e.idEmpresa, e.nomeFantasia, e.cnpj,
      en.idEndereco, en.logradouro, en.numero, en.bairro, en.cidade, en.estado, en.cep,
      a.idAmbienteProcesso, a.nomePrincipal, a.nomeAuxiliar, a.descricao,
      a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax
    FROM usuario AS solicitante
      JOIN empresa AS e ON ${EMPRESA_VISIVEL}
      LEFT JOIN endereco AS en ON en.fkEmpresa = e.idEmpresa
      LEFT JOIN ambienteProcesso AS a ON a.fkEndereco = en.idEndereco
    WHERE solicitante.idUsuario = ?
    ORDER BY e.nomeFantasia, en.idEndereco, a.idAmbienteProcesso;
  `;
  return database.executar(instrucaoSql, [idUsuario]);
}

// Só o Dono cria empresa, sempre no cliente dele. Devolve null quando não tem permissão.
async function cadastrarEmpresa(idUsuario, e, en) {
  var sqlEmpresa = `
    INSERT INTO empresa (nomeFantasia, cnpj, fkCliente)
    SELECT ?, ?, fkCliente FROM usuario
    WHERE idUsuario = ? AND cargo = 'Dono';
  `;
  var resultadoEmpresa = await database.executar(sqlEmpresa, [e.nomeFantasia, e.cnpj, idUsuario]);
  if (resultadoEmpresa.affectedRows === 0) {
    return null;
  }
  var idEmpresa = resultadoEmpresa.insertId;

  var sqlEndereco = `
    INSERT INTO endereco (logradouro, numero, bairro, cidade, estado, cep, fkEmpresa)
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `;
  var resultadoEndereco = await database.executar(sqlEndereco, [
    en.logradouro, valor(en.numero), en.bairro, en.cidade, en.estado, en.cep, idEmpresa
  ]);

  return { idEmpresa: idEmpresa, idEndereco: resultadoEndereco.insertId };
}

// Nas funções abaixo, affectedRows = 0 quer dizer que o usuário não pode mexer nesse registro

function editarEmpresa(idUsuario, idEmpresa, e) {
  var instrucaoSql = `
    UPDATE empresa AS e
      JOIN usuario AS solicitante ON solicitante.idUsuario = ?
    SET e.nomeFantasia = ?, e.cnpj = ?
    WHERE e.idEmpresa = ? AND solicitante.cargo = 'Dono' AND ${EMPRESA_VISIVEL};
  `;
  return database.executar(instrucaoSql, [idUsuario, valor(e.nomeFantasia), valor(e.cnpj), idEmpresa]);
}

function cadastrarEndereco(idUsuario, idEmpresa, en) {
  var instrucaoSql = `
    INSERT INTO endereco (logradouro, numero, bairro, cidade, estado, cep, fkEmpresa)
    SELECT ?, ?, ?, ?, ?, ?, e.idEmpresa
    FROM empresa AS e
      JOIN usuario AS solicitante ON solicitante.idUsuario = ?
    WHERE e.idEmpresa = ? AND solicitante.cargo = 'Dono' AND ${EMPRESA_VISIVEL};
  `;
  return database.executar(instrucaoSql, [
    valor(en.logradouro), valor(en.numero), valor(en.bairro), valor(en.cidade), valor(en.estado), valor(en.cep),
    idUsuario, idEmpresa
  ]);
}

function editarEndereco(idUsuario, idEndereco, en) {
  var instrucaoSql = `
    UPDATE endereco AS en
      JOIN empresa AS e ON e.idEmpresa = en.fkEmpresa
      JOIN usuario AS solicitante ON solicitante.idUsuario = ?
    SET en.logradouro = ?, en.numero = ?, en.bairro = ?, en.cidade = ?, en.estado = ?, en.cep = ?
    WHERE en.idEndereco = ? AND solicitante.cargo = 'Dono' AND ${EMPRESA_VISIVEL};
  `;
  return database.executar(instrucaoSql, [
    idUsuario,
    valor(en.logradouro), valor(en.numero), valor(en.bairro), valor(en.cidade), valor(en.estado), valor(en.cep),
    idEndereco
  ]);
}

// Criar ambiente em endereço que já existe é liberado para Dono e Funcionario (só nas empresas que ele vê)
function cadastrarAmbiente(idUsuario, idEndereco, a) {
  var instrucaoSql = `
    INSERT INTO ambienteProcesso (nomePrincipal, nomeAuxiliar, descricao, temperaturaMin, temperaturaMax, umidadeMin, umidadeMax, fkEndereco)
    SELECT ?, ?, ?, ?, ?, ?, ?, en.idEndereco
    FROM endereco AS en
      JOIN empresa AS e ON e.idEmpresa = en.fkEmpresa
      JOIN usuario AS solicitante ON solicitante.idUsuario = ?
    WHERE en.idEndereco = ? AND ${EMPRESA_VISIVEL};
  `;
  return database.executar(instrucaoSql, [
    valor(a.nomePrincipal), valor(a.nomeAuxiliar), valor(a.descricao),
    valor(a.temperaturaMin), valor(a.temperaturaMax), valor(a.umidadeMin), valor(a.umidadeMax),
    idUsuario, idEndereco
  ]);
}

// Editar ambiente também é liberado para o Funcionario (só na empresa dele)
function editarAmbiente(idUsuario, idAmbiente, a) {
  var instrucaoSql = `
    UPDATE ambienteProcesso AS a
      JOIN endereco AS en ON en.idEndereco = a.fkEndereco
      JOIN empresa AS e ON e.idEmpresa = en.fkEmpresa
      JOIN usuario AS solicitante ON solicitante.idUsuario = ?
    SET a.nomePrincipal = ?, a.nomeAuxiliar = ?, a.descricao = ?,
      a.temperaturaMin = ?, a.temperaturaMax = ?, a.umidadeMin = ?, a.umidadeMax = ?
    WHERE a.idAmbienteProcesso = ? AND ${EMPRESA_VISIVEL};
  `;
  return database.executar(instrucaoSql, [
    idUsuario,
    valor(a.nomePrincipal), valor(a.nomeAuxiliar), valor(a.descricao),
    valor(a.temperaturaMin), valor(a.temperaturaMax), valor(a.umidadeMin), valor(a.umidadeMax),
    idAmbiente
  ]);
}

module.exports = {
  listar, cadastrarEmpresa, editarEmpresa, cadastrarEndereco, editarEndereco, cadastrarAmbiente, editarAmbiente
};
