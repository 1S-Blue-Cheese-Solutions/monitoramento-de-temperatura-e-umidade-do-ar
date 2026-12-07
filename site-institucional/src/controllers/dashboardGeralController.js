var dashboardGeralModel = require("../models/dashboardGeralModel");
var permissaoModel = require("../models/permissaoModel");

function idInvalido(res, id, nome) {
  if (id == undefined || id == "undefined") {
    res.status(400).send(`Seu ${nome} está undefined!`);
    return true;
  }
  return false;
}

function numero(valor) {
  return valor == null ? null : Number(valor);
}

function media(lista, campo) {
  if (lista.length == 0) return null;
  var soma = 0;
  for (var i = 0; i < lista.length; i++) soma += lista[i][campo];
  return Math.round((soma / lista.length) * 10) / 10;
}

function maior(lista, campo) {
  var resultado = 0;
  for (var i = 0; i < lista.length; i++) {
    if (lista[i][campo] > resultado) resultado = lista[i][campo];
  }
  return resultado;
}

function montarCamaras(camarasBanco, sensoresBanco, tempoForaBanco) {
  var limite = dashboardGeralModel.LIMITE_SEM_DADOS;
  var minutosForaOntem = 0;

  var camaras = camarasBanco.map(function (c) {
    var sensores = sensoresBanco
      .filter(function (s) { return s.fkAmbienteProcesso == c.idAmbienteProcesso; })
      .map(function (s, i) {
        var tempo = tempoForaBanco.find(function (t) { return t.idSensorAmbiente == s.idSensorAmbiente; }) || {};
        return {
          id: s.idSensorAmbiente,
          nome: "Sensor " + (i + 1),
          temperatura: numero(s.sensorTemperatura),
          umidade: numero(s.sensorUmidade),
          horaLeitura: s.horaLeitura || "--",
          segundosDesdeLeitura: numero(s.segundosDesdeLeitura),
          minutosForaAgora: numero(s.minutosForaAgora) || 0,
          minutosForaHoje: numero(tempo.minutosForaHoje) || 0,
          minutosForaOntem: numero(tempo.minutosForaOntem) || 0
        };
      });

    var comLeitura = sensores.filter(function (s) { return s.segundosDesdeLeitura != null; });
    var ativos = comLeitura.filter(function (s) { return s.segundosDesdeLeitura < limite; });
    var base = ativos.length > 0 ? ativos : comLeitura;

    var maisRecente = null;
    comLeitura.forEach(function (s) {
      if (maisRecente == null || s.segundosDesdeLeitura < maisRecente.segundosDesdeLeitura) maisRecente = s;
    });

    var foraOntem = maior(sensores, "minutosForaOntem");
    minutosForaOntem += foraOntem;

    return {
      id: c.idAmbienteProcesso,
      nome: c.nomeAuxiliar ? `${c.nomePrincipal} - ${c.nomeAuxiliar}` : c.nomePrincipal,
      temperaturaMinima: numero(c.temperaturaMin),
      temperaturaMaxima: numero(c.temperaturaMax),
      umidadeMinima: numero(c.umidadeMin),
      umidadeMaxima: numero(c.umidadeMax),
      temperatura: media(base, "temperatura"),
      umidade: media(base, "umidade"),
      horaLeitura: maisRecente ? maisRecente.horaLeitura : "--",
      segundosDesdeLeitura: maisRecente ? maisRecente.segundosDesdeLeitura : null,
      minutosForaAgora: maior(ativos, "minutosForaAgora"),
      minutosForaHoje: maior(sensores, "minutosForaHoje"),
      sensores: sensores
    };
  });

  return { camaras: camaras, minutosForaOntem: minutosForaOntem };
}

function listarCamaras(req, res) {
  var idEmpresa = req.params.idEmpresa;
  if (idInvalido(res, idEmpresa, "idEmpresa")) return;

  // o Funcionario só vê a empresa dele; o Dono, as do cliente dele
  permissaoModel.empresaVisivel(req.idUsuario, idEmpresa)
    .then(function (permitida) {
      if (permitida.length == 0) {
        res.status(403).send("Você não tem acesso a esta empresa.");
        return null;
      }
      return Promise.all([
        dashboardGeralModel.buscarLocal(idEmpresa),
        dashboardGeralModel.listarCamaras(idEmpresa),
        dashboardGeralModel.listarSensores(idEmpresa),
        dashboardGeralModel.tempoForaPorSensor(idEmpresa)
      ]);
    })
    .then(function (dados) {
      if (!dados) return; // já respondeu 403
      var [local, camaras, sensores, tempoFora] = dados;

      if (local.length == 0) {
        return res.status(404).send("Empresa não encontrada!");
      }

      var resposta = montarCamaras(camaras, sensores, tempoFora);
      resposta.local = local[0];
      resposta.limiteSemDados = dashboardGeralModel.LIMITE_SEM_DADOS;

      res.status(200).json(resposta);
    })
    .catch(function (erro) {
      console.log(erro);
      console.log("Houve um erro ao buscar os dados da dashboard geral: ", erro.sqlMessage);
      res.status(500).json(erro.sqlMessage);
    });
}

module.exports = { listarCamaras };
