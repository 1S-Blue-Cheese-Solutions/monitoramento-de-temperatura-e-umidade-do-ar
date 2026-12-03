var usuarioInternoModel = require("../models/usuarioInternoModel");

function listarPorEmpresa(req, res) {
    usuarioInternoModel.listarPorEmpresa(Number(req.params.idEmpresa), req.usuario.fkCliente)
        .then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum usuário encontrado!");
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao listar os usuários: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

function listarEmpresas(req, res) {
    usuarioInternoModel.listarEmpresas(req.usuario.fkCliente, req.empresaDoFuncionario)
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

async function cadastrar(req, res) {
    var { loginServer, senhaServer: senha, confirmarSenhaServer: confirmar, fkEmpresaServer } = req.body || {};
    var login = typeof loginServer === "string" ? loginServer.trim() : "";
    var fkEmpresa = typeof fkEmpresaServer === "string" || typeof fkEmpresaServer === "number"
        ? Number(fkEmpresaServer) : NaN;

    if (login.length > 45 || !/^[^\s@]+@[^\s@]+\.com$/.test(login)) {
        return res.status(400).send("Informe um e-mail terminado em .com com até 45 caracteres.");
    }
    if (typeof senha !== "string" || senha.length < 8 || senha.length > 45) {
        return res.status(400).send("A senha precisa ter entre 8 e 45 caracteres.");
    }
    if (senha !== confirmar) {
        return res.status(400).send("As senhas não coincidem.");
    }
    if (!Number.isSafeInteger(fkEmpresa) || fkEmpresa <= 0) {
        return res.status(400).send("Selecione uma empresa válida.");
    }
    if (req.empresaDoFuncionario !== null && fkEmpresa !== req.empresaDoFuncionario) {
        return res.status(403).send("A empresa selecionada está fora do escopo da conta.");
    }

    try {
        var resultado = await usuarioInternoModel.cadastrar(login, senha, req.usuario.fkCliente, fkEmpresa);
        if (resultado.affectedRows === 0) {
            return res.status(403).send("A empresa selecionada não pertence a este cliente.");
        }
        return res.status(201).json(resultado);
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") {
            return res.status(409).send("Já existe um usuário com esse login!");
        }
        console.error("Erro ao cadastrar funcionário:", erro.code || erro.name);
        return res.status(500).send("Erro ao criar login.");
    }
}

function listarPorCliente(req, res) {
    return usuarioInternoModel.listarPorCliente(req.usuario.fkCliente, req.empresaDoFuncionario)
        .then(function (usuarios) {
            return res.status(200).json(usuarios);
        })
        .catch(function (erro) {
            console.error(erro);
            return res.status(500).json({ mensagem: "Erro ao listar usuários" });
        });
}

module.exports = {
    listarPorEmpresa,
    listarEmpresas,
    cadastrar,
    listarPorCliente
};
