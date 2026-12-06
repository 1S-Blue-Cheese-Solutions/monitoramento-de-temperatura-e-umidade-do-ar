var express = require("express");
var router = express.Router();

var usuarioInternoController = require("../controllers/usuarioInternoController");

router.get("/listar", usuarioInternoController.listarVisiveis);

router.get("/empresas/:idCliente", function (req, res) {
    usuarioInternoController.listarEmpresas(req, res);
});

router.get("/empresas", usuarioInternoController.listarEmpresasPermitidas);

router.post("/cadastrar", function (req, res) {
    usuarioInternoController.cadastrar(req, res);
});

router.put("/editar/:idUsuario", function (req, res) {
    usuarioInternoController.editar(req, res);
});

router.delete("/excluir/:idUsuario", function (req, res) {
    usuarioInternoController.excluir(req, res);
});

module.exports = router;
