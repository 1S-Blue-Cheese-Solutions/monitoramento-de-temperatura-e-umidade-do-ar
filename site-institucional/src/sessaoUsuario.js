var crypto = require("node:crypto");

var chaveSessao = crypto.randomBytes(32);
var duracaoSessao = 8 * 60 * 60 * 1000;

function assinarSessao(dados) {
    return crypto.createHmac("sha256", chaveSessao).update(dados).digest();
}

function criarSessao(idUsuario) {
    var dados = `${idUsuario}.${Date.now() + duracaoSessao}`;
    return `${dados}.${assinarSessao(dados).toString("hex")}`;
}

function identificarUsuario(req) {
    var autorizacao = req.get("Authorization") || "";
    var sessao = /^Bearer (\d+)\.(\d+)\.([a-f0-9]{64})$/.exec(autorizacao);

    if (!sessao || Number(sessao[2]) <= Date.now()) {
        return null;
    }

    var assinatura = Buffer.from(sessao[3], "hex");
    var assinaturaEsperada = assinarSessao(`${sessao[1]}.${sessao[2]}`);
    return crypto.timingSafeEqual(assinatura, assinaturaEsperada) ? Number(sessao[1]) : null;
}

// Middleware: só deixa a rota seguir com login válido e guarda o id em req.idUsuario
function exigirSessao(req, res, next) {
    var idUsuario = identificarUsuario(req);

    if (!idUsuario) {
        return res.status(401).send("Entre novamente para continuar.");
    }

    req.idUsuario = idUsuario;
    next();
}

module.exports = { criarSessao, identificarUsuario, exigirSessao };
