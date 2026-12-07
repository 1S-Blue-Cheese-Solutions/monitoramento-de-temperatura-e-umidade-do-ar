var database = require("../database/config");
var { EMPRESA_VISIVEL } = require("./permissaoModel");

function listarVisiveis(idSolicitante) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.cargo, u.fkEmpresa,
            CASE WHEN u.cargo = 'Dono' THEN c.nome ELSE u.login END AS nome,
            e.nomeFantasia
        FROM usuario AS u
        JOIN cliente AS c ON c.idCliente = u.fkCliente
        JOIN empresa AS e ON e.idEmpresa = u.fkEmpresa
        JOIN usuario AS solicitante ON solicitante.idUsuario = ?
        WHERE u.idUsuario = solicitante.idUsuario
   OR (
       (
           (solicitante.cargo = 'Dono' AND e.fkCliente = solicitante.fkCliente)
           OR (solicitante.cargo = 'Funcionario' AND e.idEmpresa = solicitante.fkEmpresa)
       )
       AND (u.cargo = 'Funcionario' OR u.fkCliente = e.fkCliente)
   )
        ORDER BY e.nomeFantasia,
        CASE WHEN u.cargo = 'Dono' THEN 0 ELSE 1 END,
        nome, u.idUsuario;
    `;

    return database.executar(instrucaoSql, [idSolicitante]);
}

// Dono: empresas do cliente dele (e a empresa atual); Funcionario: só a empresa dele
function listarEmpresas(idSolicitante) {
    var instrucaoSql = `
        SELECT e.idEmpresa, e.nomeFantasia
        FROM usuario AS solicitante
        JOIN empresa AS e ON ${EMPRESA_VISIVEL}
        WHERE solicitante.idUsuario = ?
        ORDER BY e.nomeFantasia;
    `;
    return database.executar(instrucaoSql, [idSolicitante]);
}

function listarEmpresasPermitidas(idSolicitante) {
    var instrucaoSql = `
        SELECT e.idEmpresa, e.nomeFantasia
        FROM usuario AS solicitante
        JOIN empresa AS e ON (
            (solicitante.cargo = 'Dono' AND e.fkCliente = solicitante.fkCliente)
            OR
            (solicitante.cargo = 'Funcionario' AND e.idEmpresa = solicitante.fkEmpresa)
        )
        WHERE solicitante.idUsuario = ?
        ORDER BY e.idEmpresa ASC;
    `;

    return database.executar(instrucaoSql, [idSolicitante]);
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
JOIN empresa AS origem ON origem.idEmpresa = alvo.fkEmpresa
JOIN empresa AS destino ON destino.idEmpresa = ?
SET alvo.login = ?, alvo.senha = COALESCE(?, alvo.senha), alvo.fkEmpresa = destino.idEmpresa
WHERE alvo.idUsuario = ?
    AND solicitante.cargo = 'Dono'
    AND (
        (alvo.idUsuario = solicitante.idUsuario AND destino.idEmpresa = origem.idEmpresa)
        OR (alvo.cargo = 'Funcionario'
            AND origem.fkCliente = solicitante.fkCliente
            AND destino.fkCliente = solicitante.fkCliente)
    );
    `;

    return database.executar(instrucaoSql, [idSolicitante, fkEmpresa, login, senha, idUsuario]);
}

function excluir(idSolicitante, idUsuario) {
    var instrucaoSql = `
       DELETE alvo FROM usuario AS alvo
JOIN usuario AS solicitante ON solicitante.idUsuario = ?
JOIN empresa AS origem ON origem.idEmpresa = alvo.fkEmpresa
WHERE alvo.idUsuario = ?
    AND solicitante.cargo = 'Dono'
    AND alvo.cargo = 'Funcionario'
    AND origem.fkCliente = solicitante.fkCliente;
    `;
    return database.executar(instrucaoSql, [idSolicitante, idUsuario]);
}

module.exports = {
    listarVisiveis,
    listarEmpresas,
    listarEmpresasPermitidas,
    cadastrar,
    editar,
    excluir
};
