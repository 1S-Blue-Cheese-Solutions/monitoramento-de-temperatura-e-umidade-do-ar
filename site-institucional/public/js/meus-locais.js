// Linhas vindas do banco (uma por ambiente) e o local aberto no pop-up
let locais = [];
let localEditando;
// Empresa digitada no passo "Nova empresa", guardada até o endereço ser preenchido
let empresaNova = null;

const camposEndereco = ['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'estado'];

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
    headers: { "Content-Type": "application/json" },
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

  fetch(`/locais/listar/${sessionStorage.FK_CLIENTE}?idEmpresa=${sessionStorage.FK_EMPRESA}`)
    .then(function (resposta) {
      if (!resposta.ok) {
        throw new Error("Erro ao buscar locais!");
      }
      return resposta.json();
    })
    .then(function (dados) {
      // só troca o exemplo quando a API devolver pelo menos uma linha;
      // depois de carregar uma vez, a lista vazia também é mostrada (ex.: excluiu a última empresa)
      if (dados.length > 0 || locais.length > 0) {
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
        <p class="ambiente">
          <span class="bolinha">●</span> ${linha.nomePrincipal}
          <button class="btn-excluir-ambiente" title="Excluir ambiente" onclick="excluirAmbiente(${linha.idAmbienteProcesso})">✕</button>
        </p>`);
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
        <div>
          <button class="btn-link" onclick="abrirEditarEmpresa(${idEmpresa})">Editar empresa</button>
          <button class="btn-excluir" onclick="excluirEmpresa(${idEmpresa})">Excluir</button>
          <button class="btn-branco" onclick="abrirNovoEndereco(${idEmpresa})">+ Novo endereço</button>
        </div>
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
            <div>
              <button class="btn-link" onclick="abrirEditarEndereco(${idEndereco})">Editar</button>
              <button class="btn-excluir" onclick="excluirEndereco(${idEndereco})">Excluir</button>
            </div>
          </div>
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
  titulo_endereco.innerHTML = 'Novo endereço';
  div_msg_endereco.innerHTML = '';
  div_empresa_endereco.innerHTML = localEditando.nomeFantasia;
  camposEndereco.forEach(function (campo) {
    window[`input_${campo}`].value = '';
  });
  popup_novo_endereco.style.display = 'flex';
}

function abrirEditarEndereco(idEndereco, exemplo) {
  empresaNova = null;
  localEditando = exemplo || buscarEndereco(idEndereco);
  titulo_endereco.innerHTML = 'Editar endereço';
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

  ['nome_principal', 'nome_auxiliar', 'descricao', 'temp_min', 'temp_max', 'umid_min', 'umid_max'].forEach(function (campo) {
    window[`input_${campo}`].value = '';
  });
  div_msg_ambientes.innerHTML = '';
  div_endereco_ambientes.innerHTML = endereco;
  popup_ambientes.style.display = 'flex';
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
    titulo_endereco.innerHTML = 'Novo endereço';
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nomeFantasia: empresaNova.nomeFantasia,
      cnpj: empresaNova.cnpj,
      fkCliente: sessionStorage.FK_CLIENTE,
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
    enviar(`/locais/editarEndereco/${localEditando.idEndereco}`, 'PUT', endereco)
      .then(function () {
        div_msg_endereco.innerHTML = '';
        fecharPopups();
        startMeusLocais();
        abrirAmbientes(`${endereco.logradouro}, ${endereco.numero} · ${endereco.cidade} - ${endereco.estado}`);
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
    headers: { 'Content-Type': 'application/json' },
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

  if (ambiente.nomePrincipal == '') {
    div_msg_ambientes.innerHTML = 'Preencha o nome principal';
  } else if (ambiente.temperaturaMin >= ambiente.temperaturaMax) {
    div_msg_ambientes.innerHTML = 'A temperatura mínima deve ser menor que a máxima';
  } else if (ambiente.umidadeMin >= ambiente.umidadeMax) {
    div_msg_ambientes.innerHTML = 'A umidade mínima deve ser menor que a máxima';
  } else if (!localEditando.idEndereco) {
    // card de exemplo: só fecha, não salva no banco
    div_msg_ambientes.innerHTML = '';
    fecharPopups();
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

// Pede confirmação, chama a rota DELETE e recarrega a lista
// (id 0 ou vazio = card de exemplo, não exclui nada no banco)
function excluir(rota, id, pergunta) {
  if (!id || !confirm(pergunta)) {
    return;
  }

  fetch(`${rota}/${id}`, { method: 'DELETE' })
    .then(function (resposta) {
      if (resposta.ok) {
        startMeusLocais();
      } else {
        resposta.text().then(function (texto) {
          // 409 traz a mensagem do back-end; os outros erros vêm do MySQL
          alert(resposta.status == 409 ? texto : 'Não foi possível excluir');
        });
      }
    })
    .catch(function (erro) {
      console.log(erro);
      alert('Não foi possível excluir');
    });
}

function excluirEmpresa(idEmpresa) {
  let l = buscarLocal(idEmpresa);
  excluir('/locais/excluirEmpresa', idEmpresa,
    `Excluir a empresa "${l ? l.nomeFantasia : ''}"? Todos os endereços, ambientes e leituras dela também serão excluídos.`);
}

function excluirEndereco(idEndereco) {
  let en = buscarEndereco(idEndereco);
  excluir('/locais/excluirEndereco', idEndereco,
    `Excluir o endereço "${en ? `${en.logradouro}, ${en.numero}` : ''}"? Os ambientes e leituras dele também serão excluídos.`);
}

function excluirAmbiente(idAmbiente) {
  let a = locais.find(function (l) {
    return l.idAmbienteProcesso == idAmbiente;
  });
  excluir('/locais/excluirAmbiente', idAmbiente,
    `Excluir o ambiente "${a ? a.nomePrincipal : ''}"? As leituras dele também serão excluídas.`);
}

startMeusLocais();
