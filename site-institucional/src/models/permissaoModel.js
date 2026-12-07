var database = require("../database/config");

// Empresas que o usuário logado pode ver. O idUsuario vem do token do login (req.idUsuario)
// e o cargo e a empresa dele são buscados no banco.
// Precisa dos apelidos "solicitante" (usuario) e "e" (empresa).
// Dono: as empresas do cliente dele (e a empresa atual dele).
// Funcionario: só a empresa em que ele está cadastrado.
var EMPRESA_VISIVEL = `(
    (solicitante.cargo = 'Dono' AND (e.fkCliente = solicitante.fkCliente OR e.idEmpresa = solicitante.fkEmpresa))
    OR (solicitante.cargo = 'Funcionario' AND e.idEmpresa = solicitante.fkEmpresa)
)`;

function empresaVisivel(idUsuario, idEmpresa) {
    var instrucaoSql = `
        SELECT e.idEmpresa
        FROM usuario AS solicitante
        JOIN empresa AS e ON e.idEmpresa = ?
        WHERE solicitante.idUsuario = ? AND ${EMPRESA_VISIVEL};
    `;
    return database.executar(instrucaoSql, [idEmpresa, idUsuario]);
}

function ambienteVisivel(idUsuario, idAmbiente) {
    var instrucaoSql = `
        SELECT a.idAmbienteProcesso
        FROM usuario AS solicitante
        JOIN ambienteProcesso AS a ON a.idAmbienteProcesso = ?
        JOIN endereco AS en ON en.idEndereco = a.fkEndereco
        JOIN empresa AS e ON e.idEmpresa = en.fkEmpresa
        WHERE solicitante.idUsuario = ? AND ${EMPRESA_VISIVEL};
    `;
    return database.executar(instrucaoSql, [idAmbiente, idUsuario]);
}

module.exports = { EMPRESA_VISIVEL, empresaVisivel, ambienteVisivel };
