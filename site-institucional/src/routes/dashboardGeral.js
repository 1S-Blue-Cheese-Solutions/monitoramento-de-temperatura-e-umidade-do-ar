var express = require("express");
var router = express.Router();

var dashboardGeralController = require("../controllers/dashboardGeralController");
var autorizarEmpresa = require("../middlewares/escopoUsuario").autorizarEmpresa;

router.get("/camaras/:idEmpresa", autorizarEmpresa, function (req, res) {
    dashboardGeralController.listarCamaras(req, res);
});

module.exports = router;
