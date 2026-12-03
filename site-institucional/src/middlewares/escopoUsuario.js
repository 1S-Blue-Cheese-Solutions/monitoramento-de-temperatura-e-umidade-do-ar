var database = require("../database/config");

function exigirSessao(req, res, next) {
    res.set("Cache-Control", "private, no-store");
    var usuario = req.session.usuario;
    if (!usuario) {
        return res.status(401).json({ mensagem: "Faça login para continuar." });
    }

    req.usuario = usuario;
    req.empresaDoFuncionario = usuario.cargo === "Funcionario" ? usuario.fkEmpresa : null;
    next();
}

function autorizarRecurso(consulta, ...parametros) {
    return async function (req, res, next) {
        var ids = parametros.map(function (parametro) {
            var valor = req.params[parametro];
            return /^\d+$/.test(valor) ? Number(valor) : NaN;
        });
        if (ids.some(id => !Number.isSafeInteger(id) || id <= 0)) {
            return res.status(400).json({ mensagem: "Identificador inválido." });
        }

        try {
            var empresa = req.empresaDoFuncionario;
            var recursos = await database.executar(`
                SELECT 1
                FROM empresa e
                ${consulta}
                AND e.fkCliente = ? AND (? IS NULL OR e.idEmpresa = ?)
                LIMIT 1
            `, [...ids, req.usuario.fkCliente, empresa, empresa]);
            if (recursos.length === 0) {
                return res.status(403).json({ mensagem: "Recurso fora do escopo da conta." });
            }
        } catch (erro) {
            console.error("Erro ao verificar escopo da conta:", erro.code || erro.name);
            return res.status(500).json({ mensagem: "Erro ao verificar o acesso." });
        }

        next();
    };
}

var autorizarEmpresa = autorizarRecurso("WHERE e.idEmpresa = ?", "idEmpresa");
var autorizarEndereco = autorizarRecurso(`
    JOIN endereco en ON en.fkEmpresa = e.idEmpresa
    WHERE en.idEndereco = ?
`, "idEndereco");
var autorizarAmbiente = autorizarRecurso(`
    JOIN endereco en ON en.fkEmpresa = e.idEmpresa
    JOIN ambienteProcesso a ON a.fkEndereco = en.idEndereco
    WHERE a.idAmbienteProcesso = ?
`, "idAmbiente");
var autorizarSensor = autorizarRecurso(`
    JOIN endereco en ON en.fkEmpresa = e.idEmpresa
    JOIN ambienteProcesso a ON a.fkEndereco = en.idEndereco
    JOIN sensorAmbiente s ON s.fkAmbienteProcesso = a.idAmbienteProcesso
    WHERE s.idSensorAmbiente = ? AND a.idAmbienteProcesso = ?
`, "fkSensorAmbiente", "fkAmbienteProcesso");

module.exports = { exigirSessao, autorizarEmpresa, autorizarEndereco, autorizarAmbiente, autorizarSensor };
