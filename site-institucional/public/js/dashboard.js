// Os gráficos começam vazios: os dados e a faixa ideal vêm da API (rota /especifica/grafico)
// datasets: 0 = mínimo da faixa, 1 = máximo da faixa (sombreado), 2 = leituras por intervalo
// spanGaps + segment: a linha liga lacunas de até 10 min e é interrompida em lacunas maiores (sensor parado)
// suggestedMin/Max: escala de sempre, mas abre se uma leitura passar dela
let lacunaMaxima = 1;

function corDoTrecho(contexto) {
  return contexto.p1DataIndex - contexto.p0DataIndex > lacunaMaxima ? 'transparent' : undefined;
}

function raioDoPonto(contexto) {
  let dados = contexto.dataset.data;
  let i = contexto.dataIndex;
  if (dados[i] == null) {
    return 0;
  }

  let ultimo = true;
  let vizinho = false;
  for (let j = i + 1; j < dados.length; j++) {
    if (dados[j] != null) {
      ultimo = false;
      vizinho = j - i <= lacunaMaxima;
      break;
    }
  }
  for (let j = i - 1; j >= 0; j--) {
    if (dados[j] != null) {
      vizinho = vizinho || i - j <= lacunaMaxima;
      break;
    }
  }
  return ultimo || !vizinho ? 3 : 0;
}

// Temperatura
let chartTemperatura = new Chart(graficoTemperatura, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { data: [], borderWidth: 0, pointRadius: 0 },
      { data: [], borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: 'rgba(46, 139, 92, 0.1)' },
      { data: [], borderColor: '#173f73', tension: 0.3, pointRadius: raioDoPonto, spanGaps: true, segment: { borderColor: corDoTrecho } }
    ]
  },
  options: {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (item) => `${item.formattedValue} °C` } }
    },
    scales: { y: { suggestedMin: 0, suggestedMax: 16, ticks: { callback: (valor) => `${valor} °C` } } }
  }
});

// Umidade
let chartUmidade = new Chart(graficoUmidade, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { data: [], borderWidth: 0, pointRadius: 0 },
      { data: [], borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: 'rgba(46, 139, 92, 0.1)' },
      { data: [], borderColor: '#209598', tension: 0.3, pointRadius: raioDoPonto, spanGaps: true, segment: { borderColor: corDoTrecho } }
    ]
  },
  options: {
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (item) => `${item.formattedValue}%` } }
    },
    scales: { y: { suggestedMin: 80, suggestedMax: 100, ticks: { callback: (valor) => `${valor}%` } } }
  }
});

// ===== Desvios da faixa ideal =====

function segundosDoIntervalo(periodo) {
  if (periodo == 'Personalizado') {
    return input_inicio.value == input_fim.value ? 240 : 3600;
  }
  return Math.round(Number(periodo) * 3600 / 360);
}

function montarPeriodo(periodo, comDia) {
  let segundos = segundosDoIntervalo(periodo);
  let agora = Date.now() / 1000;
  let inicio = Math.floor((agora - Number(periodo) * 3600) / segundos) * segundos;
  let fim = agora;

  if (periodo == 'Personalizado') {
    inicio = new Date(input_inicio.value + 'T00:00:00').getTime() / 1000;
    fim = Math.min(new Date(input_fim.value + 'T00:00:00').getTime() / 1000 + 86400, agora);
  }

  return {
    inicio: inicio,
    segundos: segundos,
    total: Math.max(1, Math.ceil((fim - inicio) / segundos)),
    comDia: comDia
  };
}

function rotuloDaPosicao(periodo, posicao) {
  let d = new Date((periodo.inicio + posicao * periodo.segundos) * 1000);
  let hora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  if (periodo.comDia) {
    hora = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + hora;
  }
  return hora;
}

function posicionarIntervalos(dados, periodo) {
  let rotulos = [];
  let linhas = [];

  for (let i = 0; i < periodo.total; i++) {
    rotulos.push(rotuloDaPosicao(periodo, i));
    linhas.push(null);
  }

  for (let i = 0; i < dados.length; i++) {
    let segundos = new Date(dados[i].DataHora.replace(' ', 'T') + ':00').getTime() / 1000;
    let posicao = Math.round((segundos - periodo.inicio) / periodo.segundos);
    if (posicao >= 0 && posicao < periodo.total) {
      linhas[posicao] = dados[i];
    }
  }

  return { rotulos: rotulos, linhas: linhas };
}

function ladoDoIntervalo(linha, campo, minimo, maximo) {
  if (linha == null) {
    return null;
  }
  let acima = Number(linha[campo + 'Maior']) - maximo;
  let abaixo = minimo - Number(linha[campo + 'Menor']);

  if (acima <= 0 && abaixo <= 0) {
    return 0;
  }
  return acima >= abaixo ? 1 : -1;
}

function valorDoIntervalo(linha, campo, minimo, maximo) {
  let lado = ladoDoIntervalo(linha, campo, minimo, maximo);

  if (lado == null) {
    return null;
  }
  if (lado == 1) {
    return Number(linha[campo + 'Maior']);
  }
  if (lado == -1) {
    return Number(linha[campo + 'Menor']);
  }
  return Number(linha[campo]);
}

function acharDesvios(lados) {
  let trechos = [];
  let atual = null;

  for (let i = 0; i < lados.length; i++) {
    let lado = lados[i];

    if (atual != null && atual.lado == lado) {
      atual.fim = i;
    } else {
      atual = null;
      if (lado == 1 || lado == -1) {
        atual = { inicio: i, fim: i, lado: lado };
        trechos.push(atual);
      }
    }
  }

  return trechos;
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

function montarKpiDesvio(nome, campo, dados, periodo, limite) {
  let minimo = Number(dados[0].Minimo);
  let maximo = Number(dados[0].Maximo);
  let intervalos = posicionarIntervalos(dados, periodo);
  let total = periodo.total;
  let lados = [];
  let comLeitura = 0;

  for (let i = 0; i < total; i++) {
    lados.push(ladoDoIntervalo(intervalos.linhas[i], campo, minimo, maximo));
    if (lados[i] != null) {
      comLeitura++;
    }
  }

  let trechos = acharDesvios(lados);
  let intervalosFora = 0;
  let selos = '';
  let linha = '';

  for (let i = 0; i < trechos.length; i++) {
    let t = trechos[i];
    let tamanho = t.fim - t.inicio + 1;
    intervalosFora += tamanho;

    let seta = t.lado == 1 ? '↑' : '↓';
    let classe = t.lado == 1 ? 'acima' : 'abaixo';
    let horario = rotuloDaPosicao(periodo, t.inicio) + '–' + rotuloDaPosicao(periodo, t.fim + 1);

    if (i == 0) {
      selos += `<span class="dashboard-badge desvio-${classe}">${seta} ${horario}</span>`;
    }
    linha += `<div class="desvio-trecho trecho-${classe}" style="left: ${t.inicio / total * 100}%; width: ${tamanho / total * 100}%"></div>`;
  }

  if (trechos.length > 1) {
    selos += `<span class="dashboard-badge desvio-acima">+${trechos.length - 1}</span>`;
  }
  if (trechos.length == 0) {
    selos = '<span class="dashboard-badge dashboard-ok">✓ Sem desvios</span>';
  }

  let minutosFora = Math.round(intervalosFora * periodo.segundos / 60);
  let porcentagem = (comLeitura > 0 ? intervalosFora / comLeitura * 100 : 0).toFixed(1).replace('.', ',');

  document.getElementById('span_valor_' + nome).innerHTML = valorDuracao(minutosFora);
  document.getElementById('span_info_' + nome).innerHTML = `${limite} · ${porcentagem}% do período medido`;
  document.getElementById('div_selos_' + nome).innerHTML = selos;
  document.getElementById('div_linha_' + nome).innerHTML = linha;
  document.getElementById('div_horas_' + nome).innerHTML = `
    <span>${rotuloDaPosicao(periodo, 0)}</span>
    <span>${rotuloDaPosicao(periodo, Math.floor(total / 2))}</span>
    <span>${rotuloDaPosicao(periodo, total)}</span>
  `;
}

// Card de desvio sem dados (período sem leituras ou erro na busca)
function limparKpiDesvio(nome, mensagem) {
  document.getElementById('span_valor_' + nome).innerHTML = '--';
  document.getElementById('span_info_' + nome).innerHTML = mensagem;
  document.getElementById('div_selos_' + nome).innerHTML = '';
  document.getElementById('div_linha_' + nome).innerHTML = '';
  document.getElementById('div_horas_' + nome).innerHTML = '';
}

// ===== Busca na API =====

// token do login: o back-end usa para saber quem está logado e o que ele pode ver/alterar
const cabecalhoSessao = { 'Authorization': `Bearer ${sessionStorage.TOKEN_USUARIO || ''}` };

// Conta as buscas para ignorar respostas antigas quando o filtro muda rápido
let buscaDashboard = 0;

// Busca uma rota da dashboard específica.
// Resolve com a lista (vazia no 204) ou com null se o filtro já mudou (resposta antiga).
function buscarDados(rota, busca) {
  return fetch(rota, { cache: 'no-store', headers: cabecalhoSessao }).then(function (resposta) {
    if (busca != buscaDashboard) {
      return null;                         // o filtro mudou, essa resposta não vale mais
    }
    if (resposta.status == 204) {
      return [];
    }
    if (!resposta.ok) {
      throw new Error('Erro ao buscar ' + rota);
    }
    return resposta.json().then(function (dados) {
      return busca == buscaDashboard ? dados : null;
    });
  });
}

// Busca um desvio na API e monta o card
// nome: 'temperatura' ou 'umidade'. campo: coluna da resposta ('Temperatura' ou 'Umidade')
function carregarDesvio(nome, campo, rota, unidade, periodo, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      if (dados.length == 0) {
        limparKpiDesvio(nome, 'Sem leituras no período');
        return;
      }
      let minimo = Number(dados[0].Minimo);
      let maximo = Number(dados[0].Maximo);

      montarKpiDesvio(nome, campo, dados, periodo, 'Ideal ' + minimo + ' a ' + maximo + unidade);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        limparKpiDesvio(nome, 'Erro ao carregar os dados');
      }
    });
}

// Busca os intervalos do período e monta os dois gráficos
function carregarGraficos(rota, periodo, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      atualizarGraficos(dados, periodo);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        atualizarGraficos([], periodo);
      }
    });
}

// Busca as leituras fora da faixa e monta a lista de alertas recentes
function carregarAlertas(rota, comDia, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      atualizarAlertas(dados, comDia);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        limparAlertas('Erro ao carregar os alertas.');
      }
    });
}

// Desvios (kpi5/kpi6), gráficos e alertas da câmara, sensor e período escolhidos
function carregarDashboard() {
  let periodo = select_periodo.value;
  let comDia = false;

  if (periodo == 'Personalizado') {
    // sem as duas datas ou com o intervalo invertido, não busca
    if (input_inicio.value == '' || input_fim.value == '' || input_inicio.value > input_fim.value) {
      return;
    }
    periodo = input_inicio.value + '/' + input_fim.value;
    comDia = true;                         // vários dias: rótulo "12/10 15:00"
  }

  let intervalos = montarPeriodo(select_periodo.value, comDia);

  buscaDashboard++;
  let busca = buscaDashboard;

  // sem câmara ou sensor escolhido (sem login, filtros carregando ou câmara sem sensor)
  if (select_camara.value == '' || select_sensor.value == '') {
    limparCardAtual('temperatura', 'Selecione uma câmara com sensor');
    limparCardAtual('umidade', 'Selecione uma câmara com sensor');
    limparQuantidadeAlertas('');
    mostrarUltimaLeitura('--', false);
    limparKpiDesvio('temperatura', 'Selecione uma câmara com sensor');
    limparKpiDesvio('umidade', 'Selecione uma câmara com sensor');
    atualizarGraficos([], intervalos);
    limparAlertas('Selecione uma câmara com sensor.');
    return;
  }

  let ids = select_sensor.value + '/' + select_camara.value;
  let filtro = ids + '/' + periodo;
  let camara = camarasDoBanco[select_camara.value];

  // cards do topo: valor atual e alertas desde ontem não dependem do período
  carregarCardAtual('temperatura', 'Temperatura', '/especifica/kpi1/' + ids, ' °C', camara.temperaturaMin, camara.temperaturaMax, busca);
  carregarCardAtual('umidade', 'Umidade', '/especifica/kpi2/' + ids, '%', camara.umidadeMin, camara.umidadeMax, busca);
  carregarQuantidadeAlertas('/especifica/kpi4/' + ids, busca);
  carregarUltimaLeitura('/especifica/ultimaLeitura/' + ids, busca);

  carregarDesvio('temperatura', 'Temperatura', '/especifica/kpi5/' + filtro, ' °C', intervalos, busca);
  carregarDesvio('umidade', 'Umidade', '/especifica/kpi6/' + filtro, '%', intervalos, busca);
  carregarGraficos('/especifica/grafico/' + filtro, intervalos, busca);
  carregarAlertas('/especifica/alertas/' + filtro, comDia, busca);
}



// ===== Cards do topo (KPI 1, 2 e 4) e última leitura =====

// Selo do card atual: dentro, acima ou abaixo da faixa ideal da câmara
function mostrarSeloFaixa(id, valor, minimo, maximo) {
  let selo = document.getElementById(id);
  valor = Math.round(valor * 10) / 10;

  if (valor > maximo) {
    selo.className = 'dashboard-badge dashboard-bad';
    selo.innerHTML = '↑ Acima da faixa';
  } else if (valor < minimo) {
    selo.className = 'dashboard-badge dashboard-bad';
    selo.innerHTML = '↓ Abaixo da faixa';
  } else {
    selo.className = 'dashboard-badge dashboard-ok';
    selo.innerHTML = '✓ Dentro da faixa';
  }
}

// Card atual sem dados (sem câmara, sem leituras ou erro na busca)
function limparCardAtual(nome, mensagem) {
  document.getElementById('span_valor_' + nome + '_atual').innerHTML = '--';
  document.getElementById('span_info_' + nome + '_atual').innerHTML = mensagem;
  document.getElementById('span_selo_' + nome + '_atual').className = 'dashboard-badge';
  document.getElementById('span_selo_' + nome + '_atual').innerHTML = '';
}

// KPI 1 e KPI 2 - temperatura e umidade atual (última leitura do sensor)
// nome: 'temperatura' ou 'umidade'. campo: coluna da resposta. minimo/maximo: faixa da câmara
function carregarCardAtual(nome, campo, rota, unidade, minimo, maximo, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      if (dados.length == 0) {
        limparCardAtual(nome, 'Sem leituras');
        return;
      }
      let valor = Number(dados[0][campo]);

      document.getElementById('span_valor_' + nome + '_atual').innerHTML = valor.toFixed(1).replace('.', ',') + `<span class="card-unit">${unidade.trim()}</span>`;
      document.getElementById('span_info_' + nome + '_atual').innerHTML = 'Ideal ' + minimo + ' a ' + maximo + unidade;
      mostrarSeloFaixa('span_selo_' + nome + '_atual', valor, minimo, maximo);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        limparCardAtual(nome, 'Erro ao carregar os dados');
      }
    });
}

// Card de quantidade de alertas sem dados
function limparQuantidadeAlertas(mensagem) {
  document.getElementById('span_valor_alertas').innerHTML = '--';
  document.getElementById('span_info_alertas').innerHTML = mensagem;
  document.getElementById('span_selo_alertas').className = 'dashboard-badge';
  document.getElementById('span_selo_alertas').innerHTML = '';
}

// KPI 4 - quantidade de alertas desde ontem (00:00), temperatura e umidade somadas.
// O selo do card mostra o total do período selecionado (vem da rota de alertas).
function carregarQuantidadeAlertas(rota, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      // sem leituras a soma vem null: zero alertas
      let quantidade = dados.length > 0 ? Number(dados[0]['Quantidade de alertas']) || 0 : 0;

      document.getElementById('span_valor_alertas').innerHTML = quantidade + '<span class="card-unit">Alertas</span>';
      document.getElementById('span_info_alertas').innerHTML = 'Desde ontem, 00:00';
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        document.getElementById('span_valor_alertas').innerHTML = '--';
        document.getElementById('span_info_alertas').innerHTML = 'Erro ao carregar os dados';
      }
    });
}

// Segundos sem leitura para considerar o sensor parado (igual à visão geral)
let limiteSemDados = 120;

// Status no topo: "Última leitura 15:37"; bolinha cinza se o sensor estiver parado
function mostrarUltimaLeitura(texto, recente) {
  span_ultima_leitura.textContent = 'Última leitura ' + texto;
  span_status_bolinha.style.background = recente ? '' : '#9aa5b1';
  span_status_bolinha.title = recente ? 'Sensor enviando dados' : 'Sem leitura há mais de 2 minutos';
}

// Horário da leitura mais recente do sensor; mostra o dia quando não for de hoje
function carregarUltimaLeitura(rota, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      if (dados.length == 0) {
        mostrarUltimaLeitura('--', false);
        return;
      }
      let hoje = new Date();
      let diaDeHoje = String(hoje.getDate()).padStart(2, '0') + '/' + String(hoje.getMonth() + 1).padStart(2, '0');
      let texto = dados[0].DataHora.startsWith(diaDeHoje) ? dados[0].Hora : dados[0].DataHora;

      mostrarUltimaLeitura(texto, Number(dados[0].SegundosDesdeLeitura) < limiteSemDados);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        mostrarUltimaLeitura('--', false);
      }
    });
}



// ===== Alertas recentes =====

// Fora da faixa por mais que isto (°C ou pontos de %) é crítico; até isto, só alerta
let desvioCritico = 5;

// "2026-11-30 15:37:25" -> "15:37" (ou "30/11 15:37" no período personalizado)
function horaDoAlerta(dataHora, comDia) {
  let partes = dataHora.split(' ');
  let data = partes[0].split('-');
  let hora = partes[1].substring(0, 5);

  return comDia ? data[2] + '/' + data[1] + ' ' + hora : hora;
}

// Lista de alertas vazia (sem câmara escolhida ou erro na busca)
function limparAlertas(mensagem) {
  document.getElementById('div_alertas').innerHTML = `<p class="vazio">${mensagem}</p>`;
  document.getElementById('span_selo_alertas').className = 'dashboard-badge';
  document.getElementById('span_selo_alertas').innerHTML = '';
}

// Monta a lista com as leituras fora da faixa vindas da API (rota /especifica/alertas):
// só as 30 mais recentes, já em ordem. Cada linha: Tipo, Valor, Minimo, Maximo, DataHora
// e Total (quantos alertas o período tem ao todo).
function atualizarAlertas(dados, comDia) {
  let camara = camarasDoBanco[select_camara.value];
  let nomeCamara = camara ? camara.nome : 'Câmara';

  let linhas = '';
  for (let i = 0; i < dados.length; i++) {
    let valor = Number(dados[i].Valor);
    let minimo = Number(dados[i].Minimo);
    let maximo = Number(dados[i].Maximo);
    let unidade = dados[i].Tipo == 'Temperatura' ? ' °C' : '%';

    let desvio = valor > maximo ? valor - maximo : minimo - valor;
    let critico = desvio > desvioCritico;
    let classe = critico ? 'dashboard-critical' : 'dashboard-warning';
    let tipo = critico ? '✕ Crítico' : '! Alerta';

    linhas += `
      <div class="dashboard-alert ${classe}">
        <span class="alert-type">${tipo}</span>
        <span>${nomeCamara} · ${dados[i].Tipo} ${valor.toFixed(1).replace('.', ',')}${unidade} (ideal ${minimo}–${maximo}${unidade})</span>
        <span class="alert-hora">${horaDoAlerta(dados[i].DataHora, comDia)}</span>
      </div>`;
  }
  let total = dados.length > 0 ? Number(dados[0].Total) : 0;
  if (total > dados.length) {
    linhas += `<p class="vazio">Mostrando os ${dados.length} mais recentes de ${total} alertas no período.</p>`;
  }
  if (dados.length == 0) {
    linhas = '<p class="vazio">Nenhum alerta no período.</p>';
  }

  document.getElementById('div_alertas').innerHTML = linhas;

  // selo do card "Quantidade de alertas": total do período selecionado
  let selo = document.getElementById('span_selo_alertas');
  if (total > 0) {
    selo.className = 'dashboard-badge dashboard-bad';
    selo.innerHTML = total + (total == 1 ? ' alerta' : ' alertas') + ' no período selecionado';
  } else {
    selo.className = 'dashboard-badge dashboard-ok';
    selo.innerHTML = '✓ Nenhum alerta no período';
  }
}

// Troca os dados dos gráficos de temperatura e umidade com a resposta da API
// (uma linha por intervalo com leitura). O eixo vai do começo do período até agora, mesmo sem leituras.
function atualizarGraficos(dados, periodo) {
  let intervalos = posicionarIntervalos(dados, periodo);
  let total = periodo.total;
  let camara = camarasDoBanco[select_camara.value];
  lacunaMaxima = Math.max(1, Math.round(600 / periodo.segundos));
  let faixa = null;

  if (dados.length > 0) {
    faixa = {
      temperaturaMin: Number(dados[0].TemperaturaMinima),
      temperaturaMax: Number(dados[0].TemperaturaMaxima),
      umidadeMin: Number(dados[0].UmidadeMinima),
      umidadeMax: Number(dados[0].UmidadeMaxima)
    };
  } else if (camara) {
    faixa = camara;
  }

  let temperaturas = [];
  let umidades = [];
  for (let i = 0; i < total; i++) {
    let linha = intervalos.linhas[i];
    temperaturas.push(faixa ? valorDoIntervalo(linha, 'Temperatura', faixa.temperaturaMin, faixa.temperaturaMax) : null);
    umidades.push(faixa ? valorDoIntervalo(linha, 'Umidade', faixa.umidadeMin, faixa.umidadeMax) : null);
  }

  chartTemperatura.data.labels = intervalos.rotulos;
  chartTemperatura.data.datasets[0].data = faixa ? Array(total).fill(faixa.temperaturaMin) : [];
  chartTemperatura.data.datasets[1].data = faixa ? Array(total).fill(faixa.temperaturaMax) : [];
  chartTemperatura.data.datasets[2].data = temperaturas;
  chartTemperatura.update();

  chartUmidade.data.labels = intervalos.rotulos;
  chartUmidade.data.datasets[0].data = faixa ? Array(total).fill(faixa.umidadeMin) : [];
  chartUmidade.data.datasets[1].data = faixa ? Array(total).fill(faixa.umidadeMax) : [];
  chartUmidade.data.datasets[2].data = umidades;
  chartUmidade.update();
}

// Últimas 24, 12 ou 6 h, ou período personalizado
function trocarPeriodo() {
  if (select_periodo.value == 'Personalizado') {
    div_periodo.style.display = 'flex';
  } else {
    div_periodo.style.display = 'none';
  }
  carregarDashboard();
}

// Botão "Filtrar" do período personalizado (datas De/Até)
function filtrar() {
  carregarDashboard();
}


let intervaloDashboard = null;

function formatarNumero(valor) {
  return Number(valor).toFixed(1).replace('.', ',');
}

function formatarLimite(valor) {
  return String(Number(valor)).replace('.', ',');
}

function esconderAlertaFaixa() {
  div_alerta_faixa.style.display = 'none';
  div_alerta_faixa.innerHTML = '';
  span_valor_temperatura_atual.parentElement.classList.remove('card-fora-faixa');
  span_valor_umidade_atual.parentElement.classList.remove('card-fora-faixa');
  document.body.classList.remove('dashboard-com-alerta');
  document.body.style.removeProperty('--altura-alerta-faixa');
}

function linhaForaDaFaixa(nome, valor, minimo, maximo, unidade, horario) {
  valor = Math.round(valor * 10) / 10;
  let lado = '';
  if (valor > maximo) lado = 'acima';
  if (valor < minimo) lado = 'abaixo';
  if (lado == '') {
    return '';
  }

  return `<span class="alerta-faixa-linha">${nome} ${lado} do ideal: <strong>${formatarNumero(valor)}${unidade}</strong> às ${horario} (ideal ${formatarLimite(minimo)} a ${formatarLimite(maximo)}${unidade})</span>`;
}

function verificarFaixa(leitura) {
  let horario = /^\d{2}:\d{2}$/.test(leitura.Horario) ? leitura.Horario : '--:--';

  let linhaTemperatura = linhaForaDaFaixa('Temperatura', Number(leitura.Temperatura), Number(leitura.TemperaturaMin), Number(leitura.TemperaturaMax), ' °C', horario);
  let linhaUmidade = linhaForaDaFaixa('Umidade', Number(leitura.Umidade), Number(leitura.UmidadeMin), Number(leitura.UmidadeMax), '%', horario);

  if (linhaTemperatura == '' && linhaUmidade == '') {
    esconderAlertaFaixa();
    return;
  }

  div_alerta_faixa.innerHTML = `
    <span class="alerta-faixa-selo">! Fora da faixa</span>
    <div>
      <span class="alerta-faixa-titulo" id="span_alerta_faixa_titulo"></span>
      ${linhaTemperatura}
      ${linhaUmidade}
    </div>`;

  let camara = select_camara.options[select_camara.selectedIndex];
  span_alerta_faixa_titulo.textContent = (camara ? camara.text : 'Câmara') + ' está fora da faixa ideal';

  span_valor_temperatura_atual.parentElement.classList.toggle('card-fora-faixa', linhaTemperatura != '');
  span_valor_umidade_atual.parentElement.classList.toggle('card-fora-faixa', linhaUmidade != '');

  if (div_alerta_faixa.style.display == 'none') {
    div_alerta_faixa.style.display = 'grid';
  }

  document.body.classList.add('dashboard-com-alerta');
  document.body.style.setProperty('--altura-alerta-faixa', (div_alerta_faixa.offsetHeight + 11) + 'px');
}

function buscarLeituraAtual() {
  let sensor = select_sensor.value;
  let camara = select_camara.value;

  if (sensor == '' || camara == '') {
    esconderAlertaFaixa();
    return;
  }

  fetch(`/especifica/leituraAtual/${sensor}/${camara}`, { cache: 'no-store', headers: cabecalhoSessao })
    .then(function (resposta) {
      if (sensor != select_sensor.value || camara != select_camara.value) {
        return;
      }
      if (resposta.status == 204) {
        esconderAlertaFaixa();
        return;
      }
      if (resposta.ok) {
        resposta.json().then(function (leitura) {
          if (sensor == select_sensor.value && camara == select_camara.value) {
            verificarFaixa(leitura[0]);
          }
        });
      } else {
        console.log('Erro ao buscar a leitura atual: ' + resposta.status);
        esconderAlertaFaixa();
      }
    })
    .catch(function (erro) {
      console.log(erro);
      esconderAlertaFaixa();
    });
}

if (intervaloDashboard == null) {
  intervaloDashboard = setInterval(function () {
    carregarDashboard();
    buscarLeituraAtual();
  }, 30000);
}

document.addEventListener('visibilitychange', function () {
  if (!document.hidden) {
    carregarDashboard();
    buscarLeituraAtual();
  }
});


// ===== Filtros de câmara e sensor =====

// Câmaras e sensores vindos do banco (rota /especifica/filtros), preenchido por carregarFiltros()
// chave = idAmbienteProcesso, sensores = lista de idSensorAmbiente ativos
// ex.: { '2': { nome: 'Câmara de Maturação 2', sensores: [2] } }
let camarasDoBanco = {};

function adicionarOpcao(select, valor, texto) {
  let opcao = document.createElement('option');
  opcao.value = valor;
  opcao.textContent = texto;
  select.appendChild(opcao);
}

// Preenche o filtro de sensores de acordo com a câmara escolhida
function preencherSensores(sensorSelecionado) {
  let camara = camarasDoBanco[select_camara.value];
  let sensores = camara ? camara.sensores : [];
  let selecionado = sensorSelecionado || select_sensor.value;

  select_sensor.innerHTML = '';
  for (let i = 0; i < sensores.length; i++) {
    adicionarOpcao(select_sensor, sensores[i], 'Sensor ' + sensores[i]);
  }
  if (sensores.length == 0) {
    adicionarOpcao(select_sensor, '', 'Nenhum sensor ativo');
  }

  if (sensores.some(function (id) { return id == selecionado; })) {
    select_sensor.value = selecionado;
  }
}

// Busca as câmaras e sensores do cliente/empresa logado e monta os dois filtros
function carregarFiltros(camaraDaUrl, sensorDaUrl) {
  if (!sessionStorage.FK_CLIENTE) {
    select_camara.innerHTML = '';
    adicionarOpcao(select_camara, '', 'Faça login para ver as câmaras');
    preencherSensores();
    carregarDashboard();
    buscarLeituraAtual();
    return;
  }

  fetch('/especifica/filtros', { headers: cabecalhoSessao })
    .then(function (resposta) {
      if (resposta.status == 204) {
        return [];
      }
      if (!resposta.ok) {
        throw new Error('Erro ao buscar os filtros');
      }
      return resposta.json();
    })
    .then(function (linhas) {
      // uma linha por sensor: agrupa por câmara
      camarasDoBanco = {};
      select_camara.innerHTML = '';
      for (let i = 0; i < linhas.length; i++) {
        let id = String(linhas[i].idAmbienteProcesso);
        if (!camarasDoBanco[id]) {
          let nome = linhas[i].nomePrincipal;
          if (linhas[i].nomeAuxiliar) {
            nome += ' - ' + linhas[i].nomeAuxiliar;
          }
          camarasDoBanco[id] = {
            nome: nome,
            sensores: [],
            temperaturaMin: Number(linhas[i].temperaturaMin),
            temperaturaMax: Number(linhas[i].temperaturaMax),
            umidadeMin: Number(linhas[i].umidadeMin),
            umidadeMax: Number(linhas[i].umidadeMax)
          };
          adicionarOpcao(select_camara, id, nome);
        }
        if (linhas[i].idSensorAmbiente != null) {
          camarasDoBanco[id].sensores.push(String(linhas[i].idSensorAmbiente));
        }
      }
      if (linhas.length == 0) {
        adicionarOpcao(select_camara, '', 'Nenhuma câmara cadastrada');
      }

      // câmara do link da visão geral, se for do usuário
      if (camarasDoBanco[camaraDaUrl]) {
        select_camara.value = camaraDaUrl;
      }
      preencherSensores(sensorDaUrl);
      atualizarParametrosUrl();
      carregarDashboard();
      buscarLeituraAtual();
    })
    .catch(function (erro) {
      console.log(erro);
      select_camara.innerHTML = '';
      adicionarOpcao(select_camara, '', 'Erro ao carregar as câmaras');
      preencherSensores();
      carregarDashboard();
      buscarLeituraAtual();
    });
}

// Mantém câmara e sensor na URL para o link continuar funcionando ao recarregar
function atualizarParametrosUrl() {
  let parametros = new URLSearchParams(window.location.search);
  parametros.set('camara', select_camara.value);
  parametros.set('sensor', select_sensor.value);
  try {
    window.history.replaceState(null, '', '?' + parametros.toString());
  } catch (erro) {
  }
}

select_camara.addEventListener('change', function () {
  preencherSensores();
  atualizarParametrosUrl();
  carregarDashboard();
  buscarLeituraAtual();
});

select_sensor.addEventListener('change', function () {
  atualizarParametrosUrl();
  carregarDashboard();
  buscarLeituraAtual();
});

// "2026-11-30" no fuso local (o toISOString usaria UTC e poderia virar o dia)
function dataLocal(data) {
  return data.getFullYear() + '-' + String(data.getMonth() + 1).padStart(2, '0') + '-' + String(data.getDate()).padStart(2, '0');
}

// Período personalizado começa de ontem até hoje
let ontem = new Date();
ontem.setDate(ontem.getDate() - 1);
input_inicio.value = dataLocal(ontem);
input_fim.value = dataLocal(new Date());

// Primeira carga: filtros do banco (já selecionando câmara e sensor do link da visão geral),
// depois cards, desvios, gráficos e alertas do período selecionado (12 h)
let parametrosUrl = new URLSearchParams(window.location.search);
carregarFiltros(parametrosUrl.get('camara'), parametrosUrl.get('sensor'));
