var usuarioInternoModel = require("../models/usuarioInternoModel");
var sessaoUsuario = require("../sessaoUsuario");

async function listarVisiveis(req, res) {
    var idSolicitante = sessaoUsuario.identificarUsuario(req);

    if (!idSolicitante) {
        return res.status(401).send("Entre novamente para consultar os usuários.");
    }

    try {
        var usuarios = await usuarioInternoModel.listarVisiveis(idSolicitante);

        if (usuarios.length === 0) {
            return res.sendStatus(204);
        }

        return res.status(200).json(usuarios);
    } catch (erro) {
        console.log("Houve um erro ao listar os usuários:", erro.code);
        return res.status(500).send("Erro ao listar os usuários.");
    }
}

function listarEmpresas(req, res) {
    var idCliente = req.params.idCliente;

    if (idCliente == undefined || idCliente == "undefined") {
        res.status(400).send("O id do cliente está indefinido!");
        return;
    }

    // empresa atual de quem está logado (vem como ?idEmpresa=); 0 quando não vier
    var idEmpresaAtual = Number(req.query.idEmpresa) || 0;

    usuarioInternoModel.listarEmpresas(idCliente, idEmpresaAtual)
        .then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhuma empresa encontrada!");
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao listar as empresas: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

async function listarEmpresasPermitidas(req, res) {
    var idSolicitante = sessaoUsuario.identificarUsuario(req);

    if (!idSolicitante) {
        return res.status(401).send("Entre novamente para consultar as empresas.");
    }

    try {
        var empresas = await usuarioInternoModel.listarEmpresasPermitidas(idSolicitante);
        return res.status(200).json(empresas);
    } catch (erro) {
        console.log("Houve um erro ao listar as empresas:", erro.code);
        return res.status(500).send("Erro ao listar as empresas.");
    }
}

async function cadastrar(req, res) {
    var idSolicitante = sessaoUsuario.identificarUsuario(req);

    if (!idSolicitante) {
        return res.status(401).send("Entre novamente para criar um login.");
    }

    var { loginServer, senhaServer, fkEmpresaServer } = req.body || {};
    var login = typeof loginServer === "string" ? loginServer.trim() : "";
    var fkEmpresa = Number(fkEmpresaServer);

    if (!login) {
        return res.status(400).send("Informe um login.");
    }

    if (typeof senhaServer !== "string" || senhaServer.length < 8) {
        return res.status(400).send("A senha precisa ter pelo menos 8 caracteres.");
    }

    if (!Number.isSafeInteger(fkEmpresa) || fkEmpresa <= 0) {
        return res.status(400).send("Selecione uma empresa.");
    }

    try {
        var resultado = await usuarioInternoModel.cadastrar(
            idSolicitante, login, senhaServer, fkEmpresa
        );

        if (resultado.affectedRows === 0) {
            return res.status(403).send("Você não tem permissão para criar um login nesta empresa.");
        }

        return res.status(201).json(resultado);
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).send("Já existe um usuário com esse login.");
        }

        console.log("Houve um erro ao cadastrar o usuário:", erro.code);
        return res.status(500).send("Erro ao criar login.");
    }
}

async function editar(req, res) {
    var idSolicitante = sessaoUsuario.identificarUsuario(req);
    var idUsuario = Number(req.params.idUsuario);
    var { loginServer, senhaServer = "", fkEmpresaServer } = req.body || {};
    var login = typeof loginServer === "string" ? loginServer.trim() : "";
    var fkEmpresa = Number(fkEmpresaServer);

    if (!idSolicitante) {
        return res.status(401).send("Entre novamente para editar um login.");
    }
    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).send("Usuário inválido.");
    }
    if (!/^.+@.+\.com$/.test(login) || login.length > 45) {
        return res.status(400).send("Informe um e-mail terminado em .com com até 45 caracteres.");
    }
    if (typeof senhaServer !== "string" || (senhaServer !== "" && (senhaServer.length < 8 || senhaServer.length > 45))) {
        return res.status(400).send("A senha precisa ter de 8 a 45 caracteres.");
    }
    if (!Number.isSafeInteger(fkEmpresa) || fkEmpresa <= 0) {
        return res.status(400).send("Selecione uma empresa.");
    }

    try {
        var resultado = await usuarioInternoModel.editar(idSolicitante, idUsuario, login, senhaServer || null, fkEmpresa);
        if (resultado.affectedRows === 0) {
            return res.status(403).send("Você não tem permissão para editar esta conta.");
        }
        res.sendStatus(204);
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).send("Já existe um usuário com esse login.");
        }
        console.log("Houve um erro ao editar o usuário:", erro.code);
        res.status(500).send("Erro ao editar o login.");
    }
}

async function excluir(req, res) {
    var idSolicitante = sessaoUsuario.identificarUsuario(req);
    var idUsuario = Number(req.params.idUsuario);

    if (!idSolicitante) {
        return res.status(401).send("Entre novamente para excluir um login.");
    }
    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
        return res.status(400).send("Usuário inválido.");
    }
    if (idUsuario === idSolicitante) {
        return res.status(403).send("Você não pode excluir o próprio login.");
    }

    try {
        var resultado = await usuarioInternoModel.excluir(idSolicitante, idUsuario);
        if (resultado.affectedRows === 0) {
            return res.status(403).send("Você não tem permissão para excluir esta conta.");
        }
        res.sendStatus(204);
    } catch (erro) {
        console.log("Houve um erro ao excluir o usuário:", erro.code);
        res.status(500).send("Erro ao excluir o login.");
    }
}

module.exports = {
    listarVisiveis,
    listarEmpresas,
    listarEmpresasPermitidas,
    cadastrar,
    editar,
    excluir
};
