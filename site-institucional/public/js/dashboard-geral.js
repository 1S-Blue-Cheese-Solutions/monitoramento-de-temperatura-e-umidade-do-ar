// Exemplo exibido sem login; com login, é trocado pelos dados da API /dashboardGeral
let camaras = [
  {
    id: 1, nome: 'Câmara de Maturação 1 - Roquefort',
    temperaturaMinima: 8, temperaturaMaxima: 12, umidadeMinima: 90, umidadeMaxima: 98,
    temperatura: 8.9, umidade: 92.7, horaLeitura: '20:55', segundosDesdeLeitura: 3,
    minutosForaAgora: 0, minutosForaHoje: 234,
    sensores: [
      {
        id: 1, nome: 'Sensor 1',
        temperatura: 8.8, umidade: 92.9, horaLeitura: '20:55', segundosDesdeLeitura: 3,
        minutosForaAgora: 0, minutosForaHoje: 118
      },
      {
        id: 2, nome: 'Sensor 2',
        temperatura: 9.1, umidade: 92.4, horaLeitura: '20:54', segundosDesdeLeitura: 45,
        minutosForaAgora: 0, minutosForaHoje: 116
      }
    ]
  },
  {
    id: 2, nome: 'Câmara de Maturação 2 - Roquefort',
    temperaturaMinima: 8, temperaturaMaxima: 12, umidadeMinima: 85, umidadeMaxima: 95,
    temperatura: 12.9, umidade: 88.4, horaLeitura: '20:55', segundosDesdeLeitura: 2,
    minutosForaAgora: 52, minutosForaHoje: 127,
    sensores: [
      {
        id: 3, nome: 'Sensor 3',
        temperatura: 13.2, umidade: 88.0, horaLeitura: '20:55', segundosDesdeLeitura: 2,
        minutosForaAgora: 52, minutosForaHoje: 64
      },
      {
        id: 4, nome: 'Sensor 4',
        temperatura: 12.6, umidade: 88.8, horaLeitura: '20:55', segundosDesdeLeitura: 8,
        minutosForaAgora: 48, minutosForaHoje: 63
      }
    ]
  },
  {
    id: 3, nome: 'Câmara de Maturação 3 - Roquefort',
    temperaturaMinima: 8, temperaturaMaxima: 12, umidadeMinima: 85, umidadeMaxima: 95,
    temperatura: 9.7, umidade: 88.6, horaLeitura: '20:55', segundosDesdeLeitura: 4,
    minutosForaAgora: 0, minutosForaHoje: 0,
    sensores: [
      {
        id: 5, nome: 'Sensor 5',
        temperatura: 9.6, umidade: 88.7, horaLeitura: '20:55', segundosDesdeLeitura: 4,
        minutosForaAgora: 0, minutosForaHoje: 0
      },
      {
        id: 6, nome: 'Sensor 6',
        temperatura: 9.8, umidade: 88.4, horaLeitura: '20:12', segundosDesdeLeitura: 2580,
        minutosForaAgora: 0, minutosForaHoje: 0
      }
    ]
  }
];

// Total de minutos fora da faixa no dia anterior, somando as câmaras
let minutosForaOntem = 289;

let limiteSemDados = 120; // segundos sem leitura para considerar o sensor parado (a API também envia)

let dadosCarregados = !sessionStorage.FK_CLIENTE;

// ===== Dados da API =====

function mostrarCarregando() {
  span_local.textContent = 'Carregando...';
  select_empresa.innerHTML = '';
  span_valor_dentro.innerHTML = '--';
  div_selo_dentro.innerHTML = '';
  span_valor_tempo.innerHTML = '--';
  div_selo_tempo.innerHTML = '';
  span_valor_sensores.innerHTML = '--';
  div_selo_sensores.innerHTML = '';
  tbody_camaras.innerHTML = '<tr><td colspan="7">Carregando câmaras...</td></tr>';
}

// Preenche o select com as empresas do cliente e carrega a empresa atual de quem está logado
function carregarEmpresas() {
  fetch(`/usuarioInterno/empresas/${sessionStorage.FK_CLIENTE}?idEmpresa=${sessionStorage.FK_EMPRESA}`)
    .then(function (resposta) {
      if (resposta.status == 204 || !resposta.ok) {
        return [];
      }
      return resposta.json();
    })
    .then(function (empresas) {
      if (empresas.length > 0) {
        let opcoes = '';
        for (let i = 0; i < empresas.length; i++) {
          opcoes += `<option value="${empresas[i].idEmpresa}">${empresas[i].nomeFantasia}</option>`;
        }
        select_empresa.innerHTML = opcoes;
        select_empresa.value = sessionStorage.FK_EMPRESA;
      }
      carregarDashboard();
    })
    .catch(function (erro) {
      console.log(`#ERRO: ${erro}`);
      carregarDashboard();
    });
}

function carregarDashboard() {
  let idEmpresa = select_empresa.value || sessionStorage.FK_EMPRESA;

  fetch(`/dashboardGeral/camaras/${idEmpresa}`)
    .then(function (resposta) {
      if (!resposta.ok) {
        throw new Error("Erro ao buscar os dados da dashboard geral!");
      }
      return resposta.json();
    })
    .then(function (dados) {
      camaras = dados.camaras;
      minutosForaOntem = dados.minutosForaOntem;
      limiteSemDados = dados.limiteSemDados;
      dadosCarregados = true;
      mostrarLocal(dados.local);
      atualizarCards();
      atualizarTabela();
    })
    .catch(function (erro) {
      console.log(`#ERRO: ${erro}`);
      if (!dadosCarregados) {
        span_local.textContent = '';
        tbody_camaras.innerHTML = '<tr><td colspan="7">Erro ao carregar as câmaras.</td></tr>';
      }
    });
}

// "Laticínios Serra Azul · Rua das Acácias, 120 · Serro - MG"
function mostrarLocal(local) {
  let partes = [local.nomeFantasia];

  if (local.logradouro) {
    partes.push(local.numero ? `${local.logradouro}, ${local.numero}` : local.logradouro);
    partes.push(`${local.cidade} - ${local.estado}`);
  }

  span_local.textContent = partes.join(' · ');
}

// ===== Funções de apoio =====

// 8.9 -> "8,9" (sensor sem leitura -> "--")
function formatarNumero(valor) {
  if (valor == null) {
    return '--';
  }
  return valor.toFixed(1).replace('.', ',');
}

// 100 minutos -> "1 h 40 min"
function textoDuracao(minutos) {
  let horas = Math.floor(minutos / 60);
  let resto = minutos % 60;

  if (horas == 0) {
    return resto + ' min';
  } else if (resto == 0) {
    return horas + ' h';
  } else {
    return horas + ' h ' + resto + ' min';
  }
}

// 100 minutos -> "1 h 40 min" (número grande e a unidade pequena)
function valorDuracao(minutos) {
  let horas = Math.floor(minutos / 60);
  let resto = minutos % 60;

  if (horas == 0) {
    return resto + '<span class="card-unit">min</span>';
  } else if (resto == 0) {
    return horas + '<span class="card-unit">h</span>';
  } else {
    return horas + '<span class="card-unit">h</span> ' + resto + '<span class="card-unit">min</span>';
  }
}

function temperaturaFora(camara) {
  return camara.temperatura < camara.temperaturaMinima || camara.temperatura > camara.temperaturaMaxima;
}

function umidadeFora(camara) {
  return camara.umidade < camara.umidadeMinima || camara.umidade > camara.umidadeMaxima;
}

function estaFora(camara) {
  return temperaturaFora(camara) || umidadeFora(camara);
}

// segundosDesdeLeitura null = nunca enviou leitura
function enviandoDados(camara) {
  return camara.segundosDesdeLeitura != null && camara.segundosDesdeLeitura < limiteSemDados;
}

function sensorEnviandoDados(sensor) {
  return sensor.segundosDesdeLeitura != null && sensor.segundosDesdeLeitura < limiteSemDados;
}

function sensoresSemDados(camara) {
  let parados = [];
  for (let i = 0; i < camara.sensores.length; i++) {
    if (!sensorEnviandoDados(camara.sensores[i])) {
      parados.push(camara.sensores[i]);
    }
  }
  return parados;
}

// " desde 20:12" (sensor que nunca enviou leitura -> "")
function desdeQuando(sensor) {
  if (sensor.segundosDesdeLeitura == null) {
    return '';
  }
  return ` desde ${sensor.horaLeitura}`;
}

// ["Sensor 1", "Sensor 2", "Sensor 3"] -> "Sensor 1, Sensor 2 e Sensor 3"
function juntarNomes(sensores) {
  let nomes = sensores.map(function (sensor) {
    return sensor.nome;
  });
  if (nomes.length == 1) {
    return nomes[0];
  }
  return nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
}

function sensorTemperaturaFora(camara, sensor) {
  return sensor.temperatura < camara.temperaturaMinima || sensor.temperatura > camara.temperaturaMaxima;
}

function sensorUmidadeFora(camara, sensor) {
  return sensor.umidade < camara.umidadeMinima || sensor.umidade > camara.umidadeMaxima;
}

function sensorEstaFora(camara, sensor) {
  return sensorTemperaturaFora(camara, sensor) || sensorUmidadeFora(camara, sensor);
}

// "Temperatura acima do ideal"
function motivoFora(camara) {
  let partes = [];

  if (camara.temperatura > camara.temperaturaMaxima) partes.push('Temperatura acima do ideal');
  if (camara.temperatura < camara.temperaturaMinima) partes.push('Temperatura abaixo do ideal');
  if (camara.umidade > camara.umidadeMaxima) partes.push('Umidade acima do ideal');
  if (camara.umidade < camara.umidadeMinima) partes.push('Umidade abaixo do ideal');

  return partes.join(' e ');
}

// 0 = fora da faixa, 1 = sem dados (a câmara toda ou algum sensor), 2 = dentro da faixa
function gravidade(camara) {
  if (!enviandoDados(camara)) {
    return 1;
  }
  if (estaFora(camara)) {
    return 0;
  }
  return sensoresSemDados(camara).length > 0 ? 1 : 2;
}

// ===== Cards =====  
function atualizarCards() {
    let total = camaras.length;
    let fora = 0;
    let totalSensores = 0;
    let parados = []; // "Sensor 6 · Câmara de Maturação 3 - Roquefort"
    let minutosForaHoje = 0;

    for (let i = 0; i < total; i++) {
        let camara = camaras[i];

        minutosForaHoje += camara.minutosForaHoje;

        if (enviandoDados(camara) && estaFora(camara)) {
            fora++;
        }

        totalSensores += camara.sensores.length;

        let semDados = sensoresSemDados(camara);
        for (let j = 0; j < semDados.length; j++) {
            parados.push(`${semDados[j].nome} · ${camara.nome}`);
        }
    }

    let enviando = totalSensores - parados.length;

    // Fora da faixa agora (toggle porque a tela é atualizada de tempos em tempos)
    span_valor_dentro.innerHTML = `${fora}<span class="card-unit"> de ${total} câmaras</span>`;
    span_valor_dentro.classList.toggle('geral-valor-fora', fora > 0);

    if (fora == 0) {
        div_selo_dentro.innerHTML = '<span class="dashboard-badge dashboard-ok">✓ Todas dentro da faixa</span>';
    } else {
        div_selo_dentro.innerHTML = '<span class="dashboard-badge dashboard-bad">✕ Requer atenção</span>';
    }

    // Tempo fora da faixa hoje
    span_valor_tempo.innerHTML = valorDuracao(minutosForaHoje);

    if (minutosForaOntem == 0) {
        // sem tempo fora ontem não dá para calcular a porcentagem
        if (minutosForaHoje == 0) {
            div_selo_tempo.innerHTML = '<span class="dashboard-badge dashboard-ok">✓ Igual ao dia anterior</span>';
        } else {
            div_selo_tempo.innerHTML = '<span class="dashboard-badge dashboard-bad">↑ Nenhum tempo fora no dia anterior</span>';
        }
    } else {
        let variacao = Math.round(Math.abs(minutosForaHoje - minutosForaOntem) / minutosForaOntem * 100);

        if (minutosForaHoje < minutosForaOntem) {
            div_selo_tempo.innerHTML = `<span class="dashboard-badge dashboard-ok">↓ ${variacao}% a menos que o dia anterior</span>`;
        } else {
            div_selo_tempo.innerHTML = `<span class="dashboard-badge dashboard-bad">↑ ${variacao}% a mais que o dia anterior</span>`;
        }
    }

    // Sensores enviando dados
    span_valor_sensores.innerHTML = `${enviando}<span class="card-unit"> de ${totalSensores}</span>`;
    span_valor_sensores.classList.toggle('geral-valor-fora', enviando < totalSensores);

    if (parados.length == 0) {
        div_selo_sensores.innerHTML = '<span class="dashboard-badge dashboard-ok">✓ Sensores ativos</span>';
    } else {
        // lista quais sensores pararam; com muitos, mostra os 3 primeiros e a quantidade restante
        let itens = '';
        for (let i = 0; i < parados.length && i < 3; i++) {
            itens += `<li>${parados[i]}</li>`;
        }
        if (parados.length > 3) {
            itens += `<li>e mais ${parados.length - 3}</li>`;
        }

        let quantidade = parados.length == 1 ? '1 sensor sem dados' : `${parados.length} sensores sem dados`;
        div_selo_sensores.innerHTML = `<span class="dashboard-badge dashboard-bad">✕ ${quantidade}</span><ul class="geral-sensores-parados">${itens}</ul>`;
    }
}

// ===== Tabela =====

function montarSituacao(camara) {
  if (!enviandoDados(camara)) {
    return `<span class="dashboard-badge dashboard-bad">✕ Sem dados</span><span class="geral-sub">desde ${camara.horaLeitura}</span>`;
  }

  let situacao = '<span class="dashboard-badge dashboard-ok">✓ Dentro da faixa</span>';
  if (estaFora(camara)) {
    situacao = `<span class="dashboard-badge dashboard-bad">✕ Fora da faixa há ${textoDuracao(camara.minutosForaAgora)}</span><span class="geral-sub">${motivoFora(camara)}</span>`;
  }

  // a câmara ainda recebe dados de outro sensor, mas algum parou: avisa qual
  let parados = sensoresSemDados(camara);
  if (parados.length == 1) {
    situacao += `<span class="geral-sub geral-valor-fora">${parados[0].nome} sem dados${desdeQuando(parados[0])}</span>`;
  } else if (parados.length > 1) {
    situacao += `<span class="geral-sub geral-valor-fora">${juntarNomes(parados)} sem dados</span>`;
  }

  return situacao;
}

function montarSensor(camara, sensor) {
  let ativo = sensorEnviandoDados(sensor);
  let classeTemperatura = ativo && sensorTemperaturaFora(camara, sensor) ? 'geral-valor-fora' : '';
  let classeUmidade = ativo && sensorUmidadeFora(camara, sensor) ? 'geral-valor-fora' : '';

  // sensor sem dados fica em vermelho igual ao sensor fora da faixa
  let classeAlerta = !ativo || sensorEstaForaDaFaixa(camara, sensor) ? 'geral-sensor-alerta' : '';
  let seloSemDados = ativo ? '' : `<span class="geral-selo-alerta">! Sem dados${desdeQuando(sensor)}</span>`;

  return `
    <a class="geral-sensor ${classeAlerta}" href="./dashboard.html?camara=${camara.id}&sensor=${sensor.id}" aria-label="Ver dashboard do ${sensor.nome} da ${camara.nome}">
      <span class="geral-sensor-nome">${sensor.nome}${seloSemDados}</span>
      <span class="geral-sensor-kpis">
        <span class="geral-sensor-kpi">
          <span class="geral-sensor-kpi-label">Temperatura</span>
          <span class="geral-sensor-kpi-valor ${classeTemperatura}">${formatarNumero(sensor.temperatura)} °C</span>
        </span>
        <span class="geral-sensor-kpi">
          <span class="geral-sensor-kpi-label">Umidade</span>
          <span class="geral-sensor-kpi-valor ${classeUmidade}">${formatarNumero(sensor.umidade)}%</span>
        </span>
      </span>
    </a>`;
}

function montarSensores(camara) {
  let itens = '';
  let sensores = ordenarPorAlerta(camara.sensores, function (sensor) {
    return ultimaForaFaixaSensor(camara, sensor);
  });

  for (let i = 0; i < sensores.length; i++) {
    itens += montarSensor(camara, sensores[i]);
  }

  return `
    <tr class="geral-sensores-linha" id="sensores_camara_${camara.id}" hidden>
      <td colspan="7">
        <div class="geral-sensores">
          <span class="geral-sensores-titulo">Sensores da ${camara.nome}</span>
          <div class="geral-sensores-lista">${itens}</div>
        </div>
      </td>
    </tr>`;
}

function montarLinha(camara) {
  // Sensor parado: o valor antigo não fica em vermelho, porque não diz como a câmara está agora
  let ativo = enviandoDados(camara);
  let classeTemperatura = ativo && temperaturaFora(camara) ? 'geral-valor-fora' : '';
  let classeUmidade = ativo && umidadeFora(camara) ? 'geral-valor-fora' : '';

  let tempoHoje = '<span class="geral-tempo geral-tempo-zero">Nenhum</span>';
  if (camara.minutosForaHoje > 0) {
    tempoHoje = `<span class="geral-tempo">${textoDuracao(camara.minutosForaHoje)}</span>`;
  }

  let classeAlerta = '';
  let seloAlerta = '';
  if (estaForaDaFaixa(camara)) {
    classeAlerta = 'geral-linha-alerta';
    seloAlerta = '<span class="geral-selo-alerta">! Fora da faixa</span>';
  }
  // sensor sem dados deixa a linha em vermelho igual à câmara fora da faixa
  if (sensoresSemDados(camara).length > 0) {
    classeAlerta = 'geral-linha-alerta';
    seloAlerta += '<span class="geral-selo-alerta">! Sem dados</span>';
  }

  return `
    <tr class="geral-linha-camara ${classeAlerta}" data-camara="${camara.id}" aria-expanded="false">
      <td>
        <span class="geral-camara-nome">
          <strong>${camara.nome}</strong>
          ${seloAlerta}
          <span class="geral-seta" aria-hidden="true">▾</span>
        </span>
      </td>
      <td>
        <span class="geral-valor ${classeTemperatura}">${formatarNumero(camara.temperatura)} °C</span>
        <span class="geral-sub geral-ideal">ideal ${camara.temperaturaMinima} a ${camara.temperaturaMaxima} °C</span>
      </td>
      <td>
        <span class="geral-valor ${classeUmidade}">${formatarNumero(camara.umidade)}%</span>
        <span class="geral-sub geral-ideal">ideal ${camara.umidadeMinima} a ${camara.umidadeMaxima}%</span>
      </td>
      <td>${montarSituacao(camara)}</td>
      <td>${tempoHoje}</td>
      <td>${camara.horaLeitura}</td>
      <td class="geral-acao">
        <button type="button" class="btn-branco geral-btn-dashboard geral-btn-sensores" aria-expanded="false" aria-controls="sensores_camara_${camara.id}" aria-label="Ver sensores da ${camara.nome}">Sensores</button>
      </td>
    </tr>
    ${montarSensores(camara)}`;
}

function alternarSensores(id) {
  let linha = tbody_camaras.querySelector(`.geral-linha-camara[data-camara="${id}"]`);
  let painel = document.getElementById('sensores_camara_' + id);
  if (!linha || !painel) {
    return;
  }

  let aberto = !painel.hidden;
  painel.hidden = aberto;
  linha.classList.toggle('geral-linha-aberta', !aberto);
  linha.setAttribute('aria-expanded', String(!aberto));
  linha.querySelector('.geral-btn-sensores').setAttribute('aria-expanded', String(!aberto));
}

// Clique na linha (ou no botão) abre e fecha a lista de sensores
tbody_camaras.addEventListener('click', function (evento) {
  if (evento.target.closest('a')) {
    return;
  }

  let linha = evento.target.closest('.geral-linha-camara');
  if (linha) {
    alternarSensores(linha.dataset.camara);
  }
});

// Primeiro as câmaras fora da faixa, depois as sem dados; em cada grupo, quem ficou mais tempo fora hoje
function atualizarTabela() {
  let ordenadas = camaras.slice().sort(function (a, b) {
    return gravidade(a) - gravidade(b) || b.minutosForaHoje - a.minutosForaHoje;
  });
  ordenadas = ordenarPorAlerta(ordenadas, ultimaForaFaixaCamara);
  let linhas = '';

  for (let i = 0; i < ordenadas.length; i++) {
    linhas += montarLinha(ordenadas[i]);
  }

  if (ordenadas.length == 0) {
    linhas = '<tr><td colspan="7">Nenhuma câmara cadastrada para esta empresa.</td></tr>';
  }

  // mantém aberta a lista de sensores que o usuário tinha aberto antes da atualização
  let abertas = [];
  tbody_camaras.querySelectorAll('.geral-linha-aberta').forEach(function (linha) {
    abertas.push(linha.dataset.camara);
  });

  tbody_camaras.innerHTML = linhas;

  abertas.forEach(alternarSensores);
}

let alertasDoBanco = { camaras: {}, sensores: {} };

function ultimaForaFaixaCamara(camara) {
  return alertasDoBanco.camaras[camara.id] || null;
}

function ultimaForaFaixaSensor(camara, sensor) {
  return alertasDoBanco.sensores[camara.id + '_' + sensor.id] || null;
}

function estaForaDaFaixa(camara) {
  return ultimaForaFaixaCamara(camara) != null;
}

function sensorEstaForaDaFaixa(camara, sensor) {
  return ultimaForaFaixaSensor(camara, sensor) != null;
}

function ordenarPorAlerta(lista, ultimaFora) {
  let emAlerta = [];
  let normais = [];

  for (let i = 0; i < lista.length; i++) {
    if (ultimaFora(lista[i]) != null) {
      emAlerta.push(lista[i]);
    } else {
      normais.push(lista[i]);
    }
  }

  emAlerta.sort(function (a, b) {
    let horaA = ultimaFora(a);
    let horaB = ultimaFora(b);
    if (horaA == horaB) return 0;
    return horaA > horaB ? -1 : 1;
  });

  return emAlerta.concat(normais);
}

function buscarAlertaUltimasLeituras() {
  if (!sessionStorage.FK_CLIENTE) {
    return;
  }

  fetch(`/especifica/alertaUltimasLeituras/${sessionStorage.FK_CLIENTE}/${sessionStorage.FK_EMPRESA}`, { cache: 'no-store' })
    .then(function (resposta) {
      if (resposta.status == 204) {
        alertasDoBanco = { camaras: {}, sensores: {} };
        remontarTabelaComAlerta();
        return;
      }
      if (resposta.ok) {
        resposta.json().then(function (linhas) {
          alertasDoBanco = { camaras: {}, sensores: {} };

          for (let i = 0; i < linhas.length; i++) {
            if (Number(linhas[i].ForaDaFaixa) != 1) {
              continue;
            }
            let idCamara = String(linhas[i].idAmbienteProcesso);
            let hora = linhas[i].UltimaForaFaixa;

            alertasDoBanco.sensores[idCamara + '_' + linhas[i].idSensorAmbiente] = hora;
            if (!alertasDoBanco.camaras[idCamara] || hora > alertasDoBanco.camaras[idCamara]) {
              alertasDoBanco.camaras[idCamara] = hora;
            }
          }
          remontarTabelaComAlerta();
        });
      } else {
        console.log('Erro ao buscar o alerta das últimas leituras: ' + resposta.status);
      }
    })
    .catch(function (erro) {
      console.log(erro);
    });
}

function remontarTabelaComAlerta() {
  if (!dadosCarregados) {
    return;
  }
  atualizarTabela();
}

// Primeira carga da tela: sem login aparece o exemplo; com login, "Carregando..." até chegarem os dados do banco
if (sessionStorage.FK_CLIENTE) {
  mostrarCarregando();
  select_empresa.addEventListener('change', carregarDashboard);
  carregarEmpresas();
  setInterval(carregarDashboard, 30000); // atualiza a cada 30 segundos
} else {
  atualizarCards();
  atualizarTabela();
}
buscarAlertaUltimasLeituras();
