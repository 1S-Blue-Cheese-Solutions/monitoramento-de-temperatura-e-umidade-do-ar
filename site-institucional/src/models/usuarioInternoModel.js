var database = require("../database/config");

function listarPorEmpresa(idEmpresa) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.cargo, u.fkEmpresa,
            CASE WHEN u.cargo = 'Dono' THEN c.nome ELSE u.login END AS nome,
            e.nomeFantasia
        FROM usuario u
        JOIN cliente c ON u.fkCliente = c.idCliente
        JOIN empresa e ON u.fkEmpresa = e.idEmpresa
        WHERE u.fkEmpresa = ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [idEmpresa]);
}

function listarEmpresas(idCliente, idEmpresaAtual) {
    var instrucaoSql = `
        SELECT idEmpresa, nomeFantasia
        FROM empresa
        WHERE fkCliente = ? OR idEmpresa = ?
        ORDER BY nomeFantasia;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [idCliente, idEmpresaAtual]);
}

function cadastrar(idSolicitante, login, senha, fkEmpresa) {
    var instrucaoSql = `
        INSERT INTO usuario (login, senha, cargo, fkCliente, fkEmpresa)
        SELECT ?, ?, 'Funcionario', empresa.fkCliente, empresa.idEmpresa
        FROM usuario AS solicitante
        JOIN empresa ON empresa.fkCliente = solicitante.fkCliente
        WHERE solicitante.idUsuario = ?
            AND solicitante.cargo = 'Dono'
            AND empresa.idEmpresa = ?;
    `;

    return database.executar(instrucaoSql, [login, senha, idSolicitante, fkEmpresa]);
}

function editar(idSolicitante, idUsuario, login, senha, fkEmpresa) {
    var instrucaoSql = `
        UPDATE usuario AS alvo
        JOIN usuario AS solicitante ON solicitante.idUsuario = ?
            AND solicitante.fkEmpresa = alvo.fkEmpresa
        JOIN empresa AS destino ON destino.idEmpresa = ?
            AND (destino.fkCliente = solicitante.fkCliente OR destino.idEmpresa = solicitante.fkEmpresa)
        SET alvo.login = ?, alvo.senha = COALESCE(?, alvo.senha), alvo.fkEmpresa = destino.idEmpresa
        WHERE alvo.idUsuario = ?
            AND (alvo.cargo <> 'Dono' OR alvo.fkEmpresa = destino.idEmpresa);
    `;
    return database.executar(instrucaoSql, [idSolicitante, fkEmpresa, login, senha, idUsuario]);
}

function excluir(idSolicitante, idUsuario) {
    var instrucaoSql = `
        DELETE alvo FROM usuario AS alvo
        JOIN usuario AS solicitante ON solicitante.idUsuario = ?
            AND solicitante.fkEmpresa = alvo.fkEmpresa
        WHERE alvo.idUsuario = ? AND alvo.cargo <> 'Dono'
            AND alvo.idUsuario <> solicitante.idUsuario;
    `;
    return database.executar(instrucaoSql, [idSolicitante, idUsuario]);
}

module.exports = {
    listarPorEmpresa,
    listarEmpresas,
    cadastrar,
    editar,
    excluir
};
