var express = require("express");
var router = express.Router();

var usuarioInternoController = require("../controllers/usuarioInternoController");
var autorizarEmpresa = require("../middlewares/escopoUsuario").autorizarEmpresa;

router.get("/listar/:idEmpresa", autorizarEmpresa, function (req, res) {
    usuarioInternoController.listarPorEmpresa(req, res);
});

router.get("/empresas/:idCliente", function (req, res) {
    usuarioInternoController.listarEmpresas(req, res);
});

router.post("/cadastrar", function (req, res) {
    usuarioInternoController.cadastrar(req, res);
});

router.get("/listarPorCliente/:fkCliente", function (req, res) {
    usuarioInternoController.listarPorCliente(req, res);
});

module.exports = router;
