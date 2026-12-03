var database = require("../database/config");

function listarPorEmpresa(idEmpresa, idCliente) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.cargo, u.fkEmpresa,
            CASE WHEN u.cargo = 'Dono' THEN c.nome ELSE u.login END AS nome,
            e.nomeFantasia
        FROM usuario u
        JOIN cliente c ON u.fkCliente = c.idCliente
        JOIN empresa e ON u.fkEmpresa = e.idEmpresa
        WHERE u.fkEmpresa = ? AND u.fkCliente = ?;
    `;
    return database.executar(instrucaoSql, [idEmpresa, idCliente]);
}

function listarEmpresas(idCliente, idEmpresa = null) {
    var instrucaoSql = `
        SELECT idEmpresa, nomeFantasia
        FROM empresa
        WHERE fkCliente = ? AND (? IS NULL OR idEmpresa = ?)
        ORDER BY nomeFantasia;
    `;
    return database.executar(instrucaoSql, [idCliente, idEmpresa, idEmpresa]);
}

function cadastrar(login, senha, fkCliente, fkEmpresa) {
    var instrucaoSql = `
        INSERT INTO usuario (login, senha, cargo, fkCliente, fkEmpresa)
        SELECT ?, ?, 'Funcionario', fkCliente, idEmpresa
        FROM empresa
        WHERE idEmpresa = ? AND fkCliente = ?;
    `;
    return database.executar(instrucaoSql, [login, senha, fkEmpresa, fkCliente]);
}

function listarPorCliente(fkCliente, idEmpresa = null) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.cargo, e.nomeFantasia
        FROM usuario u
        LEFT JOIN empresa e ON e.idEmpresa = u.fkEmpresa AND e.fkCliente = u.fkCliente
        WHERE u.fkCliente = ? AND (? IS NULL OR e.idEmpresa = ?)
        ORDER BY u.login
    `;

    return database.executar(instrucaoSql, [fkCliente, idEmpresa, idEmpresa]);
}

module.exports = {
    listarPorEmpresa,
    listarEmpresas,
    cadastrar,
    listarPorCliente
};
