var express = require("express");
var router = express.Router();

var dashboardGeralController = require("../controllers/dashboardGeralController");

router.get("/camaras/:idEmpresa", function (req, res) {
    dashboardGeralController.listarCamaras(req, res);
});

module.exports = router;
