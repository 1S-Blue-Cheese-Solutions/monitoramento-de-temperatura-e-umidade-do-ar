// Os gráficos começam vazios: os dados e a faixa ideal vêm da API (rota /especifica/grafico)
// datasets: 0 = mínimo da faixa, 1 = máximo da faixa (sombreado), 2 = leituras por hora
// spanGaps: hora sem leitura não tem ponto, a linha só liga as leituras vizinhas
// suggestedMin/Max: escala de sempre, mas abre se uma leitura passar dela
// Temperatura
let chartTemperatura = new Chart(graficoTemperatura, {
  type: 'line',
  data: {
    labels: [],
    datasets: [
      { data: [], borderWidth: 0, pointRadius: 0 },
      { data: [], borderWidth: 0, pointRadius: 0, fill: '-1', backgroundColor: 'rgba(46, 139, 92, 0.1)' },
      { data: [], borderColor: '#173f73', tension: 0.3, spanGaps: true }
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
      { data: [], borderColor: '#209598', tension: 0.3, spanGaps: true }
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

// Percorre as leituras e junta as que ficaram fora da faixa em sequência.
// lado: 1 = acima do máximo, -1 = abaixo do mínimo
function acharDesvios(valores, minimo, maximo) {
  let trechos = [];
  let atual = null;

  for (let i = 0; i < valores.length; i++) {
    let lado = 0;
    if (valores[i] > maximo) lado = 1;
    if (valores[i] < minimo) lado = -1;

    if (atual != null && atual.lado == lado) {
      atual.fim = i;                       // continua o mesmo trecho
    } else {
      atual = null;
      if (lado != 0) {                     // trecho novo
        atual = { inicio: i, fim: i, lado: lado };
        trechos.push(atual);
      }
    }
  }

    // Descobre momento q a linha cruzou o limite, entre as duas leituras
  for (let i = 0; i < trechos.length; i++) {
    let t = trechos[i];
    let limite = t.lado == 1 ? maximo : minimo;

    if (t.inicio > 0) {                    // cruzou entre a leitura anterior e a primeira fora
      let antes = valores[t.inicio - 1];
      let depois = valores[t.inicio];
      t.inicio = (t.inicio - 1) + (limite - antes) / (depois - antes);
    }
    if (t.fim < valores.length - 1) {      // voltou entre a última fora e a próxima
      let antes = valores[t.fim];
      let depois = valores[t.fim + 1];
      t.fim = t.fim + (limite - antes) / (depois - antes);
    }
  }

  return trechos;
}

// Transforma posição fracionada em horário (ex.: 6.52 com rótulo "15:00" -> "15:31")
function horaNaPosicao(rotulos, posicao) {
  let i = Math.floor(posicao);
  let minutos = Math.round((posicao - i) * 60);

  if (minutos == 60) {                     // arredondou para a hora seguinte
    i++;
    minutos = 0;
  }
  if (i > rotulos.length - 1) {
    i = rotulos.length - 1;
  }
  if (minutos == 0) {
    return rotulos[i];
  }

  // rótulo pode ser "15:00" ou "12/10 15:00" - separa a data da hora
  let partes = rotulos[i].split(' ');
  let hora = partes.pop().split(':');
  let minutosTotais = Number(hora[1]) + minutos;
  let texto = hora[0] + ':' + String(minutosTotais).padStart(2, '0');

  return partes.length > 0 ? partes[0] + ' ' + texto : texto;
}

// As rotas por hora (kpi5/kpi6 e grafico) não devolvem as horas sem leitura.
// Monta uma posição por hora, da primeira à última leitura; hora sem leitura fica null.
// campo: 'Temperatura' ou 'Umidade'. comDia: rótulo "12/10 15:00" (período personalizado)
function posicionarHoras(resposta, campo, comDia) {
  let rotulos = [];
  let valores = [];
  if (resposta.length == 0) {
    return { rotulos: rotulos, valores: valores };
  }

  let umaHora = 60 * 60 * 1000;
  // "2026-11-30 09:00" -> data local
  let paraData = function (dataHora) {
    return new Date(dataHora.replace(' ', 'T') + ':00');
  };
  let inicio = paraData(resposta[0].DataHora);
  let fim = paraData(resposta[resposta.length - 1].DataHora);
  let total = Math.round((fim - inicio) / umaHora) + 1;

  for (let i = 0; i < total; i++) {
    let d = new Date(inicio.getTime() + i * umaHora);
    let hora = String(d.getHours()).padStart(2, '0') + ':00';
    if (comDia) {
      hora = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + hora;
    }
    rotulos.push(hora);
    valores.push(null);
  }

  // encaixa cada leitura na posição da sua hora
  for (let i = 0; i < resposta.length; i++) {
    let posicao = Math.round((paraData(resposta[i].DataHora) - inicio) / umaHora);
    valores[posicao] = Number(resposta[i][campo]);
  }

  return { rotulos: rotulos, valores: valores };
}

// Igual ao posicionarHoras, mas preenche as horas sem leitura com a reta entre a
// leitura anterior e a próxima. Usado nos desvios, que contam 1 posição = 1 hora.
function completarHoras(resposta, campo, comDia) {
  let periodo = posicionarHoras(resposta, campo, comDia);
  let valores = periodo.valores;

  let anterior = 0;
  for (let i = 1; i < valores.length; i++) {
    if (valores[i] != null) {
      for (let j = anterior + 1; j < i; j++) {
        let valor = valores[anterior] + (valores[i] - valores[anterior]) * (j - anterior) / (i - anterior);
        valores[j] = Math.round(valor * 10) / 10;
      }
      anterior = i;
    }
  }

  return periodo;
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

function montarKpiDesvio(nome, valores, rotulos, minimo, maximo, limite) {
  let total = valores.length;
  if (total == 0) {
    return;
  }

  let trechos = acharDesvios(valores, minimo, maximo);
  let intervalos = Math.max(total - 1, 1);   // espaços entre a 1ª e a última leitura
  let minutosFora = 0;
  let selos = '';
  let linha = '';

  for (let i = 0; i < trechos.length; i++) {
    let t = trechos[i];
    minutosFora += (t.fim - t.inicio) * 60;  // 1 posição = 1 hora

    let seta = t.lado == 1 ? '↑' : '↓';
    let classe = t.lado == 1 ? 'acima' : 'abaixo';
    let horaInicio = horaNaPosicao(rotulos, t.inicio);
    let horaFim = horaNaPosicao(rotulos, t.fim);
    let horario = horaInicio == horaFim ? horaInicio : horaInicio + '–' + horaFim;

    // mostra no máximo 2 selos, o resto vira "+N"
    if (i < 1) {
      selos += `<span class="dashboard-badge desvio-${classe}">${seta} ${horario}</span>`;
    }
    // trecho colorido na linha do tempo, em % da largura
    linha += `<div class="desvio-trecho trecho-${classe}" style="left: ${t.inicio / intervalos * 100}%; width: ${(t.fim - t.inicio) / intervalos * 100}%"></div>`;
  }

  if (trechos.length > 2) {
    selos += `<span class="dashboard-badge desvio-acima">+${trechos.length - 2}</span>`;
  }
  if (trechos.length == 0) {
    selos = '<span class="dashboard-badge dashboard-ok">✓ Sem desvios</span>';
  }

  minutosFora = Math.round(minutosFora);
  let porcentagem = (minutosFora / (intervalos * 60) * 100).toFixed(1).replace('.', ',');

  document.getElementById('span_valor_' + nome).innerHTML = valorDuracao(minutosFora);
  document.getElementById('span_info_' + nome).innerHTML = `${limite} · ${porcentagem}% do período`;
  document.getElementById('div_selos_' + nome).innerHTML = selos;
  document.getElementById('div_linha_' + nome).innerHTML = linha;
  document.getElementById('div_horas_' + nome).innerHTML = `
    <span>${rotulos[0]}</span>
    <span>${rotulos[Math.floor(total / 2)]}</span>
    <span>${rotulos[total - 1]}</span>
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

// Conta as buscas para ignorar respostas antigas quando o filtro muda rápido
let buscaDashboard = 0;

// Busca uma rota da dashboard específica.
// Resolve com a lista (vazia no 204) ou com null se o filtro já mudou (resposta antiga).
function buscarDados(rota, busca) {
  return fetch(rota, { cache: 'no-store' }).then(function (resposta) {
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
function carregarDesvio(nome, campo, rota, unidade, comDia, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      if (dados.length == 0) {
        limparKpiDesvio(nome, 'Sem leituras no período');
        return;
      }
      // a API não manda as horas sem leitura: completa antes de montar o card
      let periodo = completarHoras(dados, campo, comDia);
      let minimo = Number(dados[0].Minimo);
      let maximo = Number(dados[0].Maximo);

      montarKpiDesvio(nome, periodo.valores, periodo.rotulos, minimo, maximo, 'Ideal ' + minimo + ' a ' + maximo + unidade);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        limparKpiDesvio(nome, 'Erro ao carregar os dados');
      }
    });
}

// Busca as médias por hora e monta os dois gráficos
function carregarGraficos(rota, comDia, busca) {
  buscarDados(rota, busca)
    .then(function (dados) {
      if (dados == null) {
        return;
      }
      atualizarGraficos(dados, comDia);
    })
    .catch(function (erro) {
      console.log(erro);
      if (busca == buscaDashboard) {
        atualizarGraficos([], comDia);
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
    atualizarGraficos([], comDia);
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

  carregarDesvio('temperatura', 'Temperatura', '/especifica/kpi5/' + filtro, ' °C', comDia, busca);
  carregarDesvio('umidade', 'Umidade', '/especifica/kpi6/' + filtro, '%', comDia, busca);
  carregarGraficos('/especifica/grafico/' + filtro, comDia, busca);
  carregarAlertas('/especifica/alertas/' + filtro, comDia, busca);
}



// ===== Cards do topo (KPI 1, 2 e 4) e última leitura =====

// Selo do card atual: dentro, acima ou abaixo da faixa ideal da câmara
function mostrarSeloFaixa(id, valor, minimo, maximo) {
  let selo = document.getElementById(id);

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
// (uma linha por hora com Temperatura, Umidade e as faixas ideais). Lista vazia limpa os gráficos.
function atualizarGraficos(dados, comDia) {
  let temperatura = posicionarHoras(dados, 'Temperatura', comDia);
  let umidade = posicionarHoras(dados, 'Umidade', comDia);
  let total = temperatura.rotulos.length;
  let faixa = dados.length > 0 ? dados[0] : null;

  chartTemperatura.data.labels = temperatura.rotulos;
  chartTemperatura.data.datasets[0].data = faixa ? Array(total).fill(Number(faixa.TemperaturaMinima)) : [];
  chartTemperatura.data.datasets[1].data = faixa ? Array(total).fill(Number(faixa.TemperaturaMaxima)) : [];
  chartTemperatura.data.datasets[2].data = temperatura.valores;
  chartTemperatura.update();

  chartUmidade.data.labels = umidade.rotulos;
  chartUmidade.data.datasets[0].data = faixa ? Array(total).fill(Number(faixa.UmidadeMinima)) : [];
  chartUmidade.data.datasets[1].data = faixa ? Array(total).fill(Number(faixa.UmidadeMaxima)) : [];
  chartUmidade.data.datasets[2].data = umidade.valores;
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

  fetch(`/especifica/leituraAtual/${sensor}/${camara}`, { cache: 'no-store' })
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

  fetch(`/especifica/filtros/${sessionStorage.FK_CLIENTE}/${sessionStorage.FK_EMPRESA}`)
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
