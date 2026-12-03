var database = require("../database/config");

function autenticar(email, senha) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.fkCliente, u.fkEmpresa, u.cargo, c.nome
        FROM usuario u
        JOIN cliente c ON u.fkCliente = c.idCliente
        WHERE u.login = ? AND u.senha = ?;
    `;
    return database.executar(instrucaoSql, [email, senha]);
}

async function cadastrar(nomeFantasia, numeroCelular, cnpj, nome, email, senha, cpf) {
    var sqlCliente = `
        INSERT INTO cliente (nome, cpf, email, numeroCelular) VALUES (?, ?, ?, ?);
    `;
    var resultadoCliente = await database.executar(sqlCliente, [nome, cpf, email, numeroCelular]);
    var idCliente = resultadoCliente.insertId;

    var sqlEmpresa = `
        INSERT INTO empresa (nomeFantasia, cnpj, fkCliente) VALUES (?, ?, ?);
    `;
    var resultadoEmpresa = await database.executar(sqlEmpresa, [nomeFantasia, cnpj, idCliente]);
    var idEmpresa = resultadoEmpresa.insertId;

    var sqlUsuario = `
        INSERT INTO usuario (login, senha, cargo, fkCliente, fkEmpresa) VALUES (?, ?, 'Dono', ?, ?);
    `;
    return database.executar(sqlUsuario, [email, senha, idCliente, idEmpresa]);
}

module.exports = { autenticar, cadastrar };
