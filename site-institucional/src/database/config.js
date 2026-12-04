var mysql = require("mysql2");

// CONEXÃO DO BANCO MYSQL SERVER
var mySqlConfig = {
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
};

function executar(instrucao, parametros) {
    return new Promise(function (resolve, reject) {
        var conexao = mysql.createConnection(mySqlConfig);
        conexao.connect();

        function finalizar(erro, resultados) {
            conexao.end();
            if (erro) {
                reject(erro);
                return;
            }
            console.log(resultados);
            resolve(resultados);
        }

        if (parametros) {
            conexao.execute(instrucao, parametros, finalizar);
        } else {
            conexao.query(instrucao, finalizar);
        }
        conexao.on('error', function (erro) {
            return ("ERRO NO MySQL SERVER: ", erro.sqlMessage);
        });
    });
}

module.exports = {
    executar
};
