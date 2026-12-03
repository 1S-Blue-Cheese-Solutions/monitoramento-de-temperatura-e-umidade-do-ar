var mysql = require("mysql2");

// CONEXÃO DO BANCO MYSQL SERVER
var mySqlConfig = {
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
};

function executar(instrucao, valores = []) {
    return new Promise(function (resolve, reject) {
        var conexao = mysql.createConnection(mySqlConfig);

        function finalizar(erro, resultados) {
            conexao.end();
            if (erro) {
                return reject(erro);
            }
            resolve(resultados);
        }

        if (valores.length > 0) {
            conexao.execute(instrucao, valores, finalizar);
        } else {
            conexao.query(instrucao, finalizar);
        }
    });
}

module.exports = {
    executar
};
