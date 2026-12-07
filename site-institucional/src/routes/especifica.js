var express = require("express");
var router = express.Router();

var especificaController = require("../controllers/especificaController");
var permissaoModel = require("../models/permissaoModel");
var { exigirSessao } = require("../sessaoUsuario");

// Todas as rotas usam o login (token) para saber quem é o usuário e o que ele pode ver
router.use(exigirSessao);

// Rotas com sensor e ambiente na URL: só seguem se o ambiente for de uma empresa que o usuário pode ver
router.use("/:rota/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res, next) {
    permissaoModel.ambienteVisivel(req.idUsuario, req.params.fkAmbienteProcesso)
        .then(function (permitido) {
            if (permitido.length == 0) {
                return res.status(403).send("Você não tem acesso a este ambiente.");
            }
            next();
        })
        .catch(function (erro) {
            console.log(erro);
            res.status(500).json(erro.sqlMessage);
        });
});

// Filtros: câmaras (ambienteProcesso) e sensores (sensorAmbiente) que o usuário logado pode ver
// (o Funcionario só vê as da empresa dele)
router.get("/filtros", function (req, res) {
    especificaController.filtros(req, res);
});

// Horário da leitura mais recente do sensor (status no topo da dashboard)
router.get("/ultimaLeitura/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res) {
    especificaController.ultimaLeitura(req, res);
});

router.get("/leituraAtual/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res) {
    especificaController.leituraAtual(req, res);
});

router.get("/alertaUltimasLeituras", function (req, res) {
    especificaController.alertaUltimasLeituras(req, res);
});

// KPIs da dashboard específica: ids do sensor e do ambiente vêm pela URL
router.get("/kpi1/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res) {
    especificaController.kpi1(req, res);
});

router.get("/kpi2/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res) {
    especificaController.kpi2(req, res);
});

router.get("/kpi4/:fkSensorAmbiente/:fkAmbienteProcesso", function (req, res) {
    especificaController.kpi4(req, res);
});

// Desvios: período em horas (24, 12 ou 6)
router.get("/kpi5/:fkSensorAmbiente/:fkAmbienteProcesso/:horas", function (req, res) {
    especificaController.kpi5(req, res);
});

router.get("/kpi6/:fkSensorAmbiente/:fkAmbienteProcesso/:horas", function (req, res) {
    especificaController.kpi6(req, res);
});

// Desvios: período personalizado (datas no formato AAAA-MM-DD)
router.get("/kpi5/:fkSensorAmbiente/:fkAmbienteProcesso/:inicio/:fim", function (req, res) {
    especificaController.kpi5Periodo(req, res);
});

router.get("/kpi6/:fkSensorAmbiente/:fkAmbienteProcesso/:inicio/:fim", function (req, res) {
    especificaController.kpi6Periodo(req, res);
});

// Gráficos de temperatura e umidade por hora: período em horas ou personalizado
router.get("/grafico/:fkSensorAmbiente/:fkAmbienteProcesso/:horas", function (req, res) {
    especificaController.grafico(req, res);
});

router.get("/grafico/:fkSensorAmbiente/:fkAmbienteProcesso/:inicio/:fim", function (req, res) {
    especificaController.graficoPeriodo(req, res);
});

// Alertas recentes (leituras fora da faixa): período em horas ou personalizado
router.get("/alertas/:fkSensorAmbiente/:fkAmbienteProcesso/:horas", function (req, res) {
    especificaController.alertas(req, res);
});

router.get("/alertas/:fkSensorAmbiente/:fkAmbienteProcesso/:inicio/:fim", function (req, res) {
    especificaController.alertasPeriodo(req, res);
});

module.exports = router;
