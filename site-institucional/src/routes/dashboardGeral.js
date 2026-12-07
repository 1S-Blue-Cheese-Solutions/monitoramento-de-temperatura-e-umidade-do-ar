var express = require("express");
var router = express.Router();

var dashboardGeralController = require("../controllers/dashboardGeralController");
var { exigirSessao } = require("../sessaoUsuario");

// Usa o login (token) para saber quem é o usuário: o Funcionario só pode abrir a empresa dele
router.use(exigirSessao);

router.get("/camaras/:idEmpresa", function (req, res) {
    dashboardGeralController.listarCamaras(req, res);
});

module.exports = router;
