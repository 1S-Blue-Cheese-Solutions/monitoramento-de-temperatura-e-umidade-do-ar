var express = require("express");
var router = express.Router();

var locaisController = require("../controllers/locaisController");

router.get("/listar/:idCliente", locaisController.listar);
router.post("/cadastrarEmpresa", locaisController.cadastrarEmpresa);
router.put("/editarEmpresa/:idEmpresa", locaisController.editarEmpresa);
router.post("/cadastrarEndereco/:idEmpresa", locaisController.cadastrarEndereco);
router.put("/editarEndereco/:idEndereco", locaisController.editarEndereco);
router.post("/cadastrarAmbiente/:idEndereco", locaisController.cadastrarAmbiente);
router.delete("/excluirEmpresa/:idEmpresa", locaisController.excluirEmpresa);
router.delete("/excluirEndereco/:idEndereco", locaisController.excluirEndereco);
router.delete("/excluirAmbiente/:idAmbiente", locaisController.excluirAmbiente);

module.exports = router;
