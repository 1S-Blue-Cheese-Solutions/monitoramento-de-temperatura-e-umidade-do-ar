var express = require("express");
var router = express.Router();

var locaisController = require("../controllers/locaisController");
var { autorizarEmpresa, autorizarEndereco, autorizarAmbiente } = require("../middlewares/escopoUsuario");

router.param("idEmpresa", autorizarEmpresa);
router.param("idEndereco", autorizarEndereco);
router.param("idAmbiente", autorizarAmbiente);

router.get("/listar/:idCliente", locaisController.listar);
router.post("/cadastrarEmpresa", locaisController.cadastrarEmpresa);
router.put("/editarEmpresa/:idEmpresa", locaisController.editarEmpresa);
router.post("/cadastrarEndereco/:idEmpresa", locaisController.cadastrarEndereco);
router.put("/editarEndereco/:idEndereco", locaisController.editarEndereco);
router.post("/cadastrarAmbiente/:idEndereco", locaisController.cadastrarAmbiente);
router.put("/editarAmbiente/:idAmbiente", locaisController.editarAmbiente);

module.exports = router;
