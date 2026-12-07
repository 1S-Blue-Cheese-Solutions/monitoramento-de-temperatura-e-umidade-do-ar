var express = require("express");
var router = express.Router();

var usuarioInternoController = require("../controllers/usuarioInternoController");

router.get("/listar", usuarioInternoController.listarVisiveis);

// empresas que o usuário logado pode ver (select da dashboard geral)
router.get("/empresasVisiveis", usuarioInternoController.listarEmpresas);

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
