var express = require("express");
var router = express.Router();

var locaisController = require("../controllers/locaisController");
var { exigirSessao } = require("../sessaoUsuario");

// Todas as rotas usam o login (token) para saber quem é o usuário e o que ele pode ver/alterar
router.use(exigirSessao);

router.get("/listar", locaisController.listar);
router.post("/cadastrarEmpresa", locaisController.cadastrarEmpresa);
router.put("/editarEmpresa/:idEmpresa", locaisController.editarEmpresa);
router.post("/cadastrarEndereco/:idEmpresa", locaisController.cadastrarEndereco);
router.put("/editarEndereco/:idEndereco", locaisController.editarEndereco);
router.post("/cadastrarAmbiente/:idEndereco", locaisController.cadastrarAmbiente);
router.put("/editarAmbiente/:idAmbiente", locaisController.editarAmbiente);

module.exports = router;
