// Linhas vindas do banco (uma por ambiente) e o local aberto no pop-up
let locais = [];
let localEditando;
// Empresa digitada no passo "Nova empresa", guardada até o endereço ser preenchido
let empresaNova = null;

const camposEndereco = ['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'estado'];
// [sufixo do input, coluna do banco]
const camposAmbiente = [
  ['nome_principal', 'nomePrincipal'], ['nome_auxiliar', 'nomeAuxiliar'], ['descricao', 'descricao'],
  ['temp_min', 'temperaturaMin'], ['temp_max', 'temperaturaMax'], ['umid_min', 'umidadeMin'], ['umid_max', 'umidadeMax'],
];

// token do login: o back-end usa para saber quem está logado e o que ele pode ver/alterar
const cabecalhoSessao = { 'Authorization': `Bearer ${sessionStorage.TOKEN_USUARIO || ''}` };

// Funcionario só mexe em ambientes; criar/editar empresa e endereço é só do Dono
// (o back-end confere o cargo pelo token, aqui só esconde os botões)
const ehDono = sessionStorage.CARGO_USUARIO === 'Dono';

// Pop-up de ambientes: cadastrando (false) ou editando um que já existe (true)
let editandoAmbientes = false;
let ambienteEditando = null;
let ambientesDoEndereco = [];

function fecharPopups() {
  popup_nova_empresa.style.display = 'none';
  popup_editar_empresa.style.display = 'none';
  popup_novo_endereco.style.display = 'none';
  popup_ambientes.style.display = 'none';
}

// Envia o corpo em JSON e só resolve se o back-end responder ok
function enviar(rota, metodo, corpo) {
  return fetch(rota, {
    method: metodo,
    headers: { "Content-Type": "application/json", ...cabecalhoSessao },
    body: JSON.stringify(corpo),
  }).then(function (resposta) {
    if (!resposta.ok) {
      throw new Error("Erro ao salvar!");
    }
  });
}

function formatarCnpj(cnpj) {
  return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

function startMeusLocais() {
  // sem login não busca (evita o 400 no console) e o exemplo do HTML continua na tela
  if (!sessionStorage.FK_CLIENTE) {
    return;
  }

  esconderBotoesDoDono();
  fetch('/locais/listar', { headers: cabecalhoSessao })
    .then(function (resposta) {
      if (!resposta.ok) {
        throw new Error("Erro ao buscar locais!");
      }
      return resposta.json();
    })
    .then(function (dados) {
      // só troca o exemplo quando a API devolver pelo menos uma linha;
      if (dados.length > 0) {
        locais = dados;
        mostrarLocais();
      }
    })
    .catch(function (erro) {
      console.log(`#ERRO: ${erro}`);
    });
}

function mostrarLocais() {
  if (locais.length == 0) {
    div_locais.innerHTML = '<p class="vazio">Nenhuma empresa cadastrada.</p>';
    return;
  }

  // Map mantém a ordem do ORDER BY: empresa -> endereços -> ambientes
  let empresas = new Map();

  locais.forEach(function (linha) {
    if (!empresas.has(linha.idEmpresa)) {
      empresas.set(linha.idEmpresa, new Map());
    }
    let enderecos = empresas.get(linha.idEmpresa);

    // empresa sem endereço (ex.: a criada no cadastro) vem com idEndereco null
    if (!linha.idEndereco) return;

    if (!enderecos.has(linha.idEndereco)) {
      enderecos.set(linha.idEndereco, []);
    }
    if (linha.idAmbienteProcesso) {
      enderecos.get(linha.idEndereco).push(`
        <p class="ambiente"><span class="bolinha">●</span> ${linha.nomePrincipal}</p>`);
    }
  });

  div_locais.innerHTML = [...empresas].map(function ([idEmpresa, enderecos]) {
    let l = buscarLocal(idEmpresa);

    // CNPJ fica embaixo do nome da empresa; o "+ Novo endereço" cadastra o endereço
    let cabecalho = `
      <div class="empresa-header">
        <div>
          <h2>${l.nomeFantasia}</h2>
          <p>CNPJ ${formatarCnpj(l.cnpj)}</p>
        </div>
        ${!ehDono ? '' : `<div>
          <button class="btn-link" onclick="abrirEditarEmpresa(${idEmpresa})">Editar empresa</button>
          <button class="btn-branco" onclick="abrirNovoEndereco(${idEmpresa})">+ Novo endereço</button>
        </div>`}
      </div>
    `;

    if (enderecos.size == 0) {
      return `${cabecalho}
      <div class="enderecos">
        <div class="endereco-card">
          <div class="endereco-header">
            <div>
              <h3>Nenhum endereço cadastrado</h3>
            </div>
          </div>
        </div>
      </div>
    `;
    }

    // um card para cada endereço da empresa
    let cards = [...enderecos].map(function ([idEndereco, ambientes]) {
      let en = buscarEndereco(idEndereco);

      return `
        <div class="endereco-card">
          <div class="endereco-header">
            <div>
              <h3>${en.logradouro}, ${en.numero}</h3>
              <p>${en.cidade} - ${en.estado}</p>
            </div>
            ${!ehDono ? '' : `<div>
              <button class="btn-link" onclick="abrirEditarEndereco(${idEndereco})">Editar</button>
            </div>`}
          </div>
          ${ambientes.length == 0 ? '' : `
          <div class="ambientes-header">
            <span>Ambientes</span>
            <button class="btn-link" onclick="abrirEditarAmbientes(${idEndereco})">Editar</button>
          </div>`}
          ${ambientes.join('') || '<p class="vazio">Nenhum ambiente cadastrado.</p>'}
          <button class="btn-tracejado" onclick="abrirAmbientes('', ${idEndereco})">+ Adicionar ambiente</button>
        </div>
      `;
    }).join('');

    return `${cabecalho}
      <div class="enderecos">${cards}</div>
    `;
  }).join('');
}

// Esconde o "+ Nova empresa" de quem não é Dono
function esconderBotoesDoDono() {
  document.querySelector('.locais-header .btn-azul').hidden = !ehDono;
}

function buscarLocal(idEmpresa) {
  return locais.find(function (l) {
    return l.idEmpresa == idEmpresa;
  });
}

function buscarEndereco(idEndereco) {
  return locais.find(function (l) {
    return l.idEndereco == idEndereco;
  });
}

// exemplo: dados do card de exemplo (vem só do HTML, sem idEmpresa, e não salva no banco)
function abrirEditarEmpresa(idEmpresa, exemplo) {
  localEditando = exemplo || buscarLocal(idEmpresa);
  input_nome_editar.value = localEditando.nomeFantasia;
  // mantém só os números (no banco o CNPJ pode estar com máscara)
  input_cnpj_editar.value = localEditando.cnpj.replace(/\D/g, '');
  popup_editar_empresa.style.display = 'flex';
}

// Novo endereço de uma empresa que já existe
function abrirNovoEndereco(idEmpresa, exemplo) {
  empresaNova = null;
  // guarda só a empresa: assim o "Próximo" cadastra e nunca edita o endereço que já existe
  let local = exemplo || buscarLocal(idEmpresa);
  localEditando = { idEmpresa: local.idEmpresa, nomeFantasia: local.nomeFantasia };
  modoEndereco(false);
  div_msg_endereco.innerHTML = '';
  div_empresa_endereco.innerHTML = localEditando.nomeFantasia;
  camposEndereco.forEach(function (campo) {
    window[`input_${campo}`].value = '';
  });
  popup_novo_endereco.style.display = 'flex';
}

// Cadastro mostra os passos e segue para os ambientes; a edição só salva o endereço e fecha
function modoEndereco(editando) {
  titulo_endereco.innerHTML = editando ? 'Editar endereço' : 'Novo endereço';
  btn_endereco.innerHTML = editando ? 'Salvar' : 'Próximo →';
  div_passos_endereco.style.display = editando ? 'none' : '';
}

function abrirEditarEndereco(idEndereco, exemplo) {
  empresaNova = null;
  localEditando = exemplo || buscarEndereco(idEndereco);
  modoEndereco(true);
  div_msg_endereco.innerHTML = '';
  div_empresa_endereco.innerHTML = localEditando.nomeFantasia;
  camposEndereco.forEach(function (campo) {
    // o exemplo não tem CEP nem bairro
    window[`input_${campo}`].value = localEditando[campo] || '';
  });
  popup_novo_endereco.style.display = 'flex';
}

// idEndereco vem do botão "+ Adicionar ambiente" do card (0 = card de exemplo, não salva)
function abrirAmbientes(endereco, idEndereco) {
  if (idEndereco != undefined) {
    localEditando = buscarEndereco(idEndereco) || {};
    if (localEditando.idEndereco) {
      endereco = `${localEditando.logradouro}, ${localEditando.numero} · ${localEditando.cidade} - ${localEditando.estado}`;
    }
  }

  editandoAmbientes = false;
  ambienteEditando = null;
  titulo_ambientes.innerHTML = 'Ambientes';
  btn_ambiente.innerHTML = 'Concluir';
  btn_pular_ambiente.innerHTML = 'Pular';
  div_passos_ambientes.style.display = '';
  div_escolher_ambiente.style.display = 'none';
  div_campos_ambiente.style.display = '';

  limparCamposAmbiente();
  div_msg_ambientes.innerHTML = '';
  div_endereco_ambientes.innerHTML = endereco;
  popup_ambientes.style.display = 'flex';
}

function limparCamposAmbiente() {
  camposAmbiente.forEach(function ([campo]) {
    window[`input_${campo}`].value = '';
  });
}

// "Editar" dos ambientes do card: primeiro escolhe o ambiente, depois edita
// exemplo: { endereco, ambientes: [nomes] } do card de exemplo (não salva no banco)
function abrirEditarAmbientes(idEndereco, exemplo) {
  if (exemplo) {
    localEditando = {};
    ambientesDoEndereco = exemplo.ambientes.map(function (nome, i) {
      return { idAmbienteProcesso: i + 1, nomePrincipal: nome };
    });
    div_endereco_ambientes.innerHTML = exemplo.endereco;
  } else {
    localEditando = buscarEndereco(idEndereco);
    ambientesDoEndereco = locais.filter(function (l) {
      return l.idEndereco == idEndereco && l.idAmbienteProcesso;
    });
    div_endereco_ambientes.innerHTML =
      `${localEditando.logradouro}, ${localEditando.numero} · ${localEditando.cidade} - ${localEditando.estado}`;
  }

  editandoAmbientes = true;
  ambienteEditando = null;
  titulo_ambientes.innerHTML = 'Editar ambiente';
  btn_ambiente.innerHTML = 'Salvar';
  btn_pular_ambiente.innerHTML = 'Cancelar';
  div_passos_ambientes.style.display = 'none';
  div_campos_ambiente.style.display = 'none';
  div_escolher_ambiente.style.display = '';
  limparCamposAmbiente();
  div_msg_ambientes.innerHTML = '';

  select_ambiente.innerHTML = '<option value="">Selecione o ambiente</option>' +
    ambientesDoEndereco.map(function (a) {
      return `<option value="${a.idAmbienteProcesso}">${a.nomePrincipal}</option>`;
    }).join('');

  popup_ambientes.style.display = 'flex';
}

// Preenche o formulário com os dados do ambiente escolhido no select
function escolherAmbiente() {
  div_msg_ambientes.innerHTML = '';
  ambienteEditando = ambientesDoEndereco.find(function (a) {
    return a.idAmbienteProcesso == select_ambiente.value;
  }) || null;

  if (!ambienteEditando) {
    div_campos_ambiente.style.display = 'none';
    limparCamposAmbiente();
    return;
  }

  camposAmbiente.forEach(function ([campo, coluna]) {
    let valor = ambienteEditando[coluna];
    window[`input_${campo}`].value = valor == null ? '' : valor;
  });
  div_campos_ambiente.style.display = '';
}

function abrirNovaEmpresa() {
  input_nome_nova.value = '';
  input_cnpj_nova.value = '';
  div_msg_nova.innerHTML = '';
  popup_nova_empresa.style.display = 'flex';
}

// Passo 1 da nova empresa: valida e segue para o endereço (só salva no banco depois dele)
function salvarNovaEmpresa() {
  let nome = input_nome_nova.value;
  let cnpj = input_cnpj_nova.value;

  if (nome == '') {
    div_msg_nova.innerHTML = 'Preencha o nome fantasia';
  } else if (!/^\d{14}$/.test(cnpj)) {
    div_msg_nova.innerHTML = 'O CNPJ deve ter 14 números';
  } else {
    div_msg_nova.innerHTML = '';
    empresaNova = { nomeFantasia: nome, cnpj: cnpj };

    fecharPopups();
    modoEndereco(false);
    div_msg_endereco.innerHTML = '';
    div_empresa_endereco.innerHTML = nome;
    camposEndereco.forEach(function (campo) {
      window[`input_${campo}`].value = '';
    });
    popup_novo_endereco.style.display = 'flex';
  }
}

// Passo 2 da nova empresa: grava empresa + endereço e abre o cadastro de ambientes
function cadastrarEmpresaComEndereco(endereco) {
  fetch('/locais/cadastrarEmpresa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...cabecalhoSessao },
    body: JSON.stringify({
      nomeFantasia: empresaNova.nomeFantasia,
      cnpj: empresaNova.cnpj,
      endereco: endereco
    })
  }).then(function (resposta) {
    if (resposta.ok) {
      resposta.json().then(function (ids) {
        // o passo de ambientes usa localEditando.idEndereco
        localEditando = { idEndereco: ids.idEndereco, idEmpresa: ids.idEmpresa };
        empresaNova = null;
        div_msg_endereco.innerHTML = '';
        fecharPopups();
        startMeusLocais();
        abrirAmbientes(`${endereco.logradouro}, ${endereco.numero} · ${endereco.cidade} - ${endereco.estado}`);
      });
    } else {
      resposta.text().then(function (texto) {
        div_msg_endereco.innerHTML = texto || 'Não foi possível criar a empresa';
      });
    }
  }).catch(function (erro) {
    console.log(erro);
    div_msg_endereco.innerHTML = 'Não foi possível criar a empresa';
  });
}

function salvarEditarEmpresa() {
  let nome = input_nome_editar.value;
  let cnpj = input_cnpj_editar.value;

  if (nome == '') {
    div_msg_editar.innerHTML = 'Preencha o nome fantasia';
  } else if (!/^\d{14}$/.test(cnpj)) {
    div_msg_editar.innerHTML = 'O CNPJ deve ter 14 números';
  } else if (!localEditando.idEmpresa) {
    // card de exemplo: só fecha, não salva no banco
    div_msg_editar.innerHTML = '';
    fecharPopups();
  } else {
    enviar(`/locais/editarEmpresa/${localEditando.idEmpresa}`, 'PUT', { nomeFantasia: nome, cnpj: cnpj })
      .then(function () {
        div_msg_editar.innerHTML = '';
        fecharPopups();
        startMeusLocais();
      })
      .catch(function () {
        div_msg_editar.innerHTML = 'Não foi possível salvar a empresa';
      });
  }
}

function proximo() {
  let endereco = {};
  camposEndereco.forEach(function (campo) {
    endereco[campo] = window[`input_${campo}`].value;
  });

  if (!/^\d{8}$/.test(endereco.cep)) {
    div_msg_endereco.innerHTML = 'O CEP deve ter 8 números';
  } else if (endereco.logradouro == '' || endereco.numero == '' || endereco.bairro == '' || endereco.cidade == '') {
    div_msg_endereco.innerHTML = 'Preencha todos os campos';
  } else if (endereco.estado.length != 2) {
    div_msg_endereco.innerHTML = 'O estado deve ter 2 letras';
  } else if (empresaNova) {
    endereco.estado = endereco.estado.toUpperCase();
    cadastrarEmpresaComEndereco(endereco);
  } else if (!localEditando.idEmpresa) {
    // card de exemplo: só fecha, não salva no banco
    div_msg_endereco.innerHTML = '';
    fecharPopups();
  } else if (!localEditando.idEndereco) {
    endereco.estado = endereco.estado.toUpperCase();
    cadastrarEnderecoDaEmpresa(endereco);
  } else {
    endereco.estado = endereco.estado.toUpperCase();
    enviar(`/locais/editarEndereco/${localEditando.idEndereco}`, 'PUT', endereco)
      .then(function () {
        div_msg_endereco.innerHTML = '';
        fecharPopups();
        startMeusLocais();
      })
      .catch(function () {
        div_msg_endereco.innerHTML = 'Não foi possível salvar o endereço';
      });
  }
}

// Grava o endereço de uma empresa que já existe e segue para os ambientes
function cadastrarEnderecoDaEmpresa(endereco) {
  fetch(`/locais/cadastrarEndereco/${localEditando.idEmpresa}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...cabecalhoSessao },
    body: JSON.stringify(endereco)
  }).then(function (resposta) {
    if (resposta.ok) {
      resposta.json().then(function (resultado) {
        localEditando.idEndereco = resultado.insertId;
        div_msg_endereco.innerHTML = '';
        fecharPopups();
        startMeusLocais();
        abrirAmbientes(`${endereco.logradouro}, ${endereco.numero} · ${endereco.cidade} - ${endereco.estado}`);
      });
    } else {
      div_msg_endereco.innerHTML = 'Não foi possível salvar o endereço';
    }
  }).catch(function (erro) {
    console.log(erro);
    div_msg_endereco.innerHTML = 'Não foi possível salvar o endereço';
  });
}

function salvarAmbiente() {
  let ambiente = {
    nomePrincipal: input_nome_principal.value,
    nomeAuxiliar: input_nome_auxiliar.value,
    descricao: input_descricao.value,
    temperaturaMin: Number(input_temp_min.value),
    temperaturaMax: Number(input_temp_max.value),
    umidadeMin: Number(input_umid_min.value),
    umidadeMax: Number(input_umid_max.value),
  };

  if (editandoAmbientes && !ambienteEditando) {
    div_msg_ambientes.innerHTML = 'Escolha o ambiente que deseja editar';
  } else if (ambiente.nomePrincipal == '') {
    div_msg_ambientes.innerHTML = 'Preencha o nome principal';
  } else if (ambiente.temperaturaMin >= ambiente.temperaturaMax) {
    div_msg_ambientes.innerHTML = 'A temperatura mínima deve ser menor que a máxima';
  } else if (ambiente.umidadeMin >= ambiente.umidadeMax) {
    div_msg_ambientes.innerHTML = 'A umidade mínima deve ser menor que a máxima';
  } else if (!localEditando.idEndereco) {
    // card de exemplo: só fecha, não salva no banco
    div_msg_ambientes.innerHTML = '';
    fecharPopups();
  } else if (editandoAmbientes) {
    enviar(`/locais/editarAmbiente/${ambienteEditando.idAmbienteProcesso}`, 'PUT', ambiente)
      .then(function () {
        div_msg_ambientes.innerHTML = '';
        fecharPopups();
        startMeusLocais();
      })
      .catch(function () {
        div_msg_ambientes.innerHTML = 'Não foi possível salvar o ambiente';
      });
  } else {
    enviar(`/locais/cadastrarAmbiente/${localEditando.idEndereco}`, 'POST', ambiente)
      .then(function () {
        div_msg_ambientes.innerHTML = '';
        fecharPopups();
        startMeusLocais();
      })
      .catch(function () {
        div_msg_ambientes.innerHTML = 'Não foi possível salvar o ambiente';
      });
  }
}

startMeusLocais();
