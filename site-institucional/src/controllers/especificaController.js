var especificaModel = require("../models/especificaModel");

// Filtros - câmaras e sensores do cliente/empresa logado
function filtros(req, res) {
var fkCliente = req.params.fkCliente;
var fkEmpresa = req.params.fkEmpresa;

    if (fkCliente == undefined || fkCliente == "undefined" || isNaN(Number(fkCliente))) {
        return res.status(400).send("Seu fkCliente está undefined!");
    }
    // usuário sem empresa: busca só pelas empresas do cliente
    if (isNaN(Number(fkEmpresa))) {
        fkEmpresa = 0;
    }

        especificaModel.filtros(Number(fkCliente), Number(fkEmpresa)).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar os filtros: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}


// KPI 1 - temperatura atual
function kpi1(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    }

        especificaModel.kpi1(fkSensorAmbiente, fkAmbienteProcesso).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar a temperatura atual: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// KPI 2 - umidade atual
function kpi2(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    }

        especificaModel.kpi2(fkSensorAmbiente, fkAmbienteProcesso).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar a umidade atual: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// KPI 4 - quantidade de alertas
function kpi4(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    }

        especificaModel.kpi4(fkSensorAmbiente, fkAmbienteProcesso).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar a quantidade de alertas: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Confere se o período é um dos valores do select (24, 12 ou 6 horas)
function horasValidas(horas) {
    return horas == "24" || horas == "12" || horas == "6";
}

// Confere se as datas são AAAA-MM-DD válidas e se o início não passa do fim
function datasValidas(inicio, fim) {
    var formato = /^\d{4}-\d{2}-\d{2}$/;

    if (!formato.test(inicio) || !formato.test(fim)) {
        return false;
    }
    if (isNaN(Date.parse(inicio)) || isNaN(Date.parse(fim))) {
        return false;
    }
    return inicio <= fim;
}

// KPI 5 - desvio de temperatura
function kpi5(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var horas = req.params.horas;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!horasValidas(horas)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.kpi5(fkSensorAmbiente, fkAmbienteProcesso, horas).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o desvio de temperatura: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// KPI 6 - desvio de umidade
function kpi6(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var horas = req.params.horas;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!horasValidas(horas)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.kpi6(fkSensorAmbiente, fkAmbienteProcesso, horas).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o desvio de umidade: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// KPI 5 - desvio de temperatura (período personalizado)
function kpi5Periodo(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var inicio = req.params.inicio;
var fim = req.params.fim;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!datasValidas(inicio, fim)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.kpi5Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o desvio de temperatura do período: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// KPI 6 - desvio de umidade (período personalizado)
function kpi6Periodo(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var inicio = req.params.inicio;
var fim = req.params.fim;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!datasValidas(inicio, fim)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.kpi6Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o desvio de umidade do período: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Gráfico - temperatura e umidade por hora
function grafico(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var horas = req.params.horas;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!horasValidas(horas)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.grafico(fkSensorAmbiente, fkAmbienteProcesso, horas).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o gráfico: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Gráfico - temperatura e umidade por hora (período personalizado)
function graficoPeriodo(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var inicio = req.params.inicio;
var fim = req.params.fim;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!datasValidas(inicio, fim)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.graficoPeriodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o gráfico do período: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Alertas recentes - leituras fora da faixa ideal
function alertas(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var horas = req.params.horas;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!horasValidas(horas)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.alertas(fkSensorAmbiente, fkAmbienteProcesso, horas).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar os alertas recentes: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Alertas recentes - leituras fora da faixa ideal (período personalizado)
function alertasPeriodo(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;
var inicio = req.params.inicio;
var fim = req.params.fim;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    } else if (!datasValidas(inicio, fim)) {
        return res.status(400).send("Período inválido!");
    }

        especificaModel.alertasPeriodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar os alertas do período: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

// Última leitura - horário da leitura mais recente do sensor
function ultimaLeitura(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    }

        especificaModel.ultimaLeitura(fkSensorAmbiente, fkAmbienteProcesso).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar a última leitura: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

function leituraAtual(req, res) {
var fkSensorAmbiente = req.params.fkSensorAmbiente;
var fkAmbienteProcesso = req.params.fkAmbienteProcesso;

    if (fkSensorAmbiente == undefined || fkSensorAmbiente == "undefined") {
        return res.status(400).send("Seu fkSensorAmbiente está undefined!");
    } else if (fkAmbienteProcesso == undefined || fkAmbienteProcesso == "undefined") {
        return res.status(400).send("Seu fkAmbienteProcesso está undefined!");
    }

        especificaModel.leituraAtual(fkSensorAmbiente, fkAmbienteProcesso).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar a leitura atual: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

function alertaUltimasLeituras(req, res) {
var fkCliente = req.params.fkCliente;
var fkEmpresa = req.params.fkEmpresa;

    if (fkCliente == undefined || fkCliente == "undefined" || isNaN(Number(fkCliente))) {
        return res.status(400).send("Seu fkCliente está undefined!");
    }
    if (isNaN(Number(fkEmpresa))) {
        fkEmpresa = 0;
    }

        especificaModel.alertaUltimasLeituras(Number(fkCliente), Number(fkEmpresa)).then(function (resultado) {
            if (resultado.length > 0) {
                res.status(200).json(resultado);
            } else {
                res.status(204).send("Nenhum resultado encontrado!")
            }
        }).catch(function (erro) {
            console.log(erro);
            console.log("Houve um erro ao buscar o alerta das últimas leituras: ", erro.sqlMessage);
            res.status(500).json(erro.sqlMessage);
        });
}

module.exports = {
    filtros,
    ultimaLeitura,
    leituraAtual,
    alertaUltimasLeituras,
    grafico,
    graficoPeriodo,
    alertas,
    alertasPeriodo,
    kpi1,
    kpi2,
    kpi4,
    kpi5,
    kpi6,
    kpi5Periodo,
    kpi6Periodo
}
