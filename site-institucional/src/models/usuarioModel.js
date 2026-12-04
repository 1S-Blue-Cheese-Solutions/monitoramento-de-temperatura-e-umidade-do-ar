var database = require("../database/config")

function autenticar(email, senha) {
    var instrucaoSql = `
        SELECT u.idUsuario, u.login, u.fkCliente, u.fkEmpresa, u.cargo,
            CASE WHEN u.cargo = 'Dono' THEN c.nome ELSE u.login END AS nome
        FROM usuario u
        JOIN cliente c ON u.fkCliente = c.idCliente 
        JOIN empresa e ON u.fkEmpresa = e.idEmpresa
        WHERE u.login = ? AND u.senha = ?;
    `
    return database.executar(instrucaoSql, [email, senha]);
}

// Coloque os mesmos parâmetros aqui. Vá para a var instrucaoSql
async function cadastrar(nomeFantasia, numeroCelular, cnpj, nome, email, senha, cpf) {
    console.log("ACESSEI O USUARIO MODEL \n\n function cadastrar():", nome, email, senha, cpf);

    var sqlCliente = `
        INSERT INTO cliente (nome, cpf, email, numeroCelular)
        VALUES ('${nome}', '${cpf}', '${email}', '${numeroCelular}');
    `;
    var resultadoCliente = await database.executar(sqlCliente);
    var idCliente = resultadoCliente.insertId;

    var sqlEmpresa = `
        INSERT INTO empresa (nomeFantasia, cnpj, fkCliente)
        VALUES ('${nomeFantasia}', '${cnpj}', ${idCliente});
    `;

    var resultadoEmpresa = await database.executar(sqlEmpresa);
    var idEmpresa = resultadoEmpresa.insertId;
    
    var sqlUsuario = `
        INSERT INTO usuario (login, senha, cargo, fkCliente, fkEmpresa)
        VALUES ('${email}', '${senha}', 'Dono', ${idCliente}, ${idEmpresa});
    `;
    return database.executar(sqlUsuario);
}

module.exports = {
    autenticar,
    cadastrar
};
