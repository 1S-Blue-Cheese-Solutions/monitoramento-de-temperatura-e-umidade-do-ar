var locaisModel = require("../models/locaisModel");

// Devolve o resultado do model ou o erro do MySQL, como no usuarioController
function responder(res, promessa) {
  promessa
    .then(function (resultado) {
      res.json(resultado);
    })
    .catch(function (erro) {
      console.log(erro);
      res.status(500).json(erro.sqlMessage);
    });
}

// Como responder, mas devolve 403 quando o usuário não pode mexer nesse registro (nenhuma linha afetada)
function responderAlteracao(res, promessa) {
  promessa
    .then(function (resultado) {
      if (resultado.affectedRows === 0) {
        return res.status(403).send("Você não tem permissão para alterar este registro.");
      }
      res.json(resultado);
    })
    .catch(function (erro) {
      console.log(erro);
      res.status(500).json(erro.sqlMessage);
    });
}

// Responde 400 e retorna true quando o id da rota não veio
function idInvalido(res, id, nome) {
  if (id == undefined || id == "undefined") {
    res.status(400).send(`Seu ${nome} está undefined!`);
    return true;
  }
  return false;
}

// req.idUsuario vem do token do login (middleware exigirSessao nas rotas);
// o cargo e a empresa dele são buscados no banco
function listar(req, res) {
  responder(res, locaisModel.listar(req.idUsuario));
}

// Cria a empresa junto com o endereço (o endereço é obrigatório para ela aparecer na tela)
function cadastrarEmpresa(req, res) {
  var e = req.body;
  var en = e.endereco || {};

  if (!e.nomeFantasia) {
    return res.status(400).send("Preencha o nome fantasia!");
  }
  if (!/^\d{14}$/.test(e.cnpj || "")) {
    return res.status(400).send("O CNPJ deve ter 14 números!");
  }
  if (!/^\d{8}$/.test(en.cep || "") || !en.logradouro || !en.bairro || !en.cidade || !en.estado || en.estado.length != 2) {
    return res.status(400).send("Endereço incompleto!");
  }

  locaisModel.cadastrarEmpresa(req.idUsuario, e, en)
    .then(function (resultado) {
      if (!resultado) {
        return res.status(403).send("Só o dono pode cadastrar empresas.");
      }
      res.status(201).json(resultado);
    })
    .catch(function (erro) {
      console.log(erro);
      if (erro.code == "ER_DUP_ENTRY") {
        res.status(409).send("Já existe uma empresa com esse CNPJ!");
      } else {
        res.status(500).json(erro.sqlMessage);
      }
    });
}

function editarEmpresa(req, res) {
  var idEmpresa = req.params.idEmpresa;
  if (idInvalido(res, idEmpresa, "idEmpresa")) return;
  responderAlteracao(res, locaisModel.editarEmpresa(req.idUsuario, idEmpresa, req.body));
}

function cadastrarEndereco(req, res) {
  var idEmpresa = req.params.idEmpresa;
  if (idInvalido(res, idEmpresa, "idEmpresa")) return;
  responderAlteracao(res, locaisModel.cadastrarEndereco(req.idUsuario, idEmpresa, req.body));
}

function editarEndereco(req, res) {
  var idEndereco = req.params.idEndereco;
  if (idInvalido(res, idEndereco, "idEndereco")) return;
  responderAlteracao(res, locaisModel.editarEndereco(req.idUsuario, idEndereco, req.body));
}

function cadastrarAmbiente(req, res) {
  var idEndereco = req.params.idEndereco;
  if (idInvalido(res, idEndereco, "idEndereco")) return;
  responderAlteracao(res, locaisModel.cadastrarAmbiente(req.idUsuario, idEndereco, req.body));
}

function editarAmbiente(req, res) {
  var idAmbiente = req.params.idAmbiente;
  if (idInvalido(res, idAmbiente, "idAmbiente")) return;
  responderAlteracao(res, locaisModel.editarAmbiente(req.idUsuario, idAmbiente, req.body));
}

module.exports = {
  listar, cadastrarEmpresa, editarEmpresa, cadastrarEndereco, editarEndereco, cadastrarAmbiente, editarAmbiente
};
