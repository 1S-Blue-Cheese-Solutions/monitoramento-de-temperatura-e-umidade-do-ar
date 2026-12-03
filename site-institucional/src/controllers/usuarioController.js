var usuarioModel = require("../models/usuarioModel");

async function autenticar(req, res) {
    var { emailServer: email, senhaServer: senha } = req.body || {};

    if (typeof email !== "string" || !email || typeof senha !== "string" || !senha) {
        return res.status(400).send("Informe o e-mail e a senha.");
    }

    try {
        var usuarios = await usuarioModel.autenticar(email, senha);
        if (usuarios.length !== 1) {
            return res.status(403).send("E-mail e/ou senha inválido(s)");
        }

        var usuario = usuarios[0];
        req.session.regenerate(function (erro) {
            if (erro) {
                return res.status(500).send("Erro ao iniciar a sessão.");
            }

            req.session.usuario = {
                idUsuario: usuario.idUsuario,
                fkCliente: usuario.fkCliente,
                fkEmpresa: usuario.fkEmpresa,
                cargo: usuario.cargo
            };

            res.status(200).json({
                id: usuario.idUsuario,
                email: usuario.login,
                fkCliente: usuario.fkCliente,
                fkEmpresa: usuario.fkEmpresa,
                cargo: usuario.cargo,
                nome: usuario.nome
            });
        });
    } catch (erro) {
        console.error("Erro ao autenticar usuário:", erro.code || erro.name);
        res.status(500).send("Erro ao realizar o login.");
    }
}

function sair(req, res) {
    req.session.destroy(function (erro) {
        if (erro) {
            return res.status(500).send("Erro ao encerrar a sessão.");
        }

        res.clearCookie("sessao");
        res.sendStatus(204);
    });
}

function cadastrar(req, res) {
    // Crie uma variável que vá recuperar os valores do arquivo cadastro.html
    var nomeFantasia = req.body.nomeFantasiaServer;
    var cnpj = req.body.cnpjServer;
    var numeroCelular = req.body.numeroCelularServer;
    var nome = req.body.nomeServer;
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;
    var cpf = req.body.cpfServer;

    // Faça as validações dos valores
    if (nomeFantasia == undefined){
        res.status(400).send("Seu nome fantasia está undefined!");
    } else if (cnpj == undefined) {
        res.status(400).send("Seu CNPJ está undefined!");
    } else if (numeroCelular == undefined) {
        res.status(400).send("Seu número de celular está undefined!");
    } else if (nome == undefined) {
        res.status(400).send("Seu nome está undefined!");
    } else if (email == undefined) {
        res.status(400).send("Seu email está undefined!");
    } else if (senha == undefined) {
        res.status(400).send("Sua senha está undefined!");
    } else if (cpf == undefined) {
        res.status(400).send("Seu CPF está undefined!");
    } else {

        // Passe os valores como parâmetro e vá para o arquivo usuarioModel.js
        usuarioModel.cadastrar(nomeFantasia, numeroCelular, cnpj, nome, email, senha, cpf)
            .then(
                function (resultado) {
                    res.json(resultado);
                }
            ).catch(
                function (erro) {
                    console.log(erro);
                    console.log(
                        "\nHouve um erro ao realizar o cadastro! Erro: ",
                        erro.sqlMessage
                    );
                    res.status(500).json(erro.sqlMessage);
                }
            );
    }
}

module.exports = {
    autenticar,
    sair,
    cadastrar
}