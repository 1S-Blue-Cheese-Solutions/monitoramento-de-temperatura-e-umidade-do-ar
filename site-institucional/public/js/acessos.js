let usuarioSelecionado = null;
let ultimaConsultaUsuarios = 0;
document.getElementById('btn_novo_login').hidden = sessionStorage.CARGO_USUARIO !== 'Dono';

function fecharPopups(evento) {
  if (evento) {
    evento.preventDefault();
  }
  if (btn_salvar_editar.disabled || btn_confirmar_excluir.disabled) {
    return;
  }

  popup_novo_login.style.display = 'none';
  popup_excluir_login.close();
  popup_editar_login.close();
  usuarioSelecionado = null;
}

function abrirNovoLogin() {
  input_login_novo.value = '';
  input_senha_novo.value = '';
  input_confirmar_novo.value = '';
  select_sala_novo.value = select_sala_novo.options[1]?.value || '';
  div_msg_novo.textContent = '';
  popup_novo_login.style.display = 'flex';
}

function abrirEditarLogin(usuario) {
  usuarioSelecionado = usuario;
  input_login_editar.value = usuario.login;
  input_senha_editar.value = '';
  input_confirmar_editar.value = '';
  div_msg_editar.textContent = '';

  selecionarEmpresaEditada(usuario.fkEmpresa, usuario.nomeFantasia);
  select_sala_editar.disabled = usuario.cargo === 'Dono';
  btn_excluir.hidden = usuario.cargo === 'Dono' || usuario.idUsuario === Number(sessionStorage.ID_USUARIO);

  popup_editar_login.showModal();
}

function selecionarEmpresaEditada(idEmpresa, nomeFantasia) {
  let valor = String(idEmpresa);
  select_sala_editar.value = valor;
  if (select_sala_editar.value !== valor) {
    select_sala_editar.add(new Option(nomeFantasia, valor, false, true));
  }
}

async function carregarEmpresas() {
  let idCliente = sessionStorage.FK_CLIENTE;

  // sem login não busca (evita o 400 no console)
  if (!idCliente) {
    return;
  }

  try {
    let resposta = await fetch(`/usuarioInterno/empresas`, { headers: { 'Authorization': `Bearer ${sessionStorage.TOKEN_USUARIO || ''}` } });
    if (!resposta.ok) {
      throw new Error('Erro ao listar empresas');
    }

    let empresas = resposta.status === 204 ? [] : await resposta.json();
    let empresaSelecionada = select_sala_editar.selectedOptions[0];
    let placeholder = new Option('Selecione uma empresa', '');
    placeholder.disabled = true;
    let opcoes = empresas.map(function (empresa) {
      return new Option(empresa.nomeFantasia, empresa.idEmpresa);
    });

    select_sala_novo.replaceChildren(placeholder, ...opcoes);
    select_sala_novo.value = opcoes[0]?.value || '';
    select_sala_editar.replaceChildren(...Array.from(select_sala_novo.options, function (opcao) {
      return opcao.cloneNode(true);
    }));

    if (usuarioSelecionado && empresaSelecionada) {
      selecionarEmpresaEditada(empresaSelecionada.value, empresaSelecionada.textContent);
    }
  } catch (erro) {
    console.log(erro);
  }
}

function criarLogin() {
  let login = input_login_novo.value;
  let senha = input_senha_novo.value;
  let confirmar = input_confirmar_novo.value;
  let fkEmpresa = select_sala_novo.value;

  if (login == '') {
    div_msg_novo.textContent = 'Informe um login';
  } else if (!(login.includes('@') && login.endsWith('.com'))) {
    div_msg_novo.textContent = 'O login deve ser um e-mail (com \'@\' e terminando em \'.com\')';
  } else if (senha.length < 8) {
    div_msg_novo.textContent = 'A senha precisa ter pelo menos 8 caracteres';
  } else if (senha != confirmar) {
    div_msg_novo.textContent = 'As senhas não coincidem';
  } else if (fkEmpresa == '') {
    div_msg_novo.textContent = 'Selecione uma empresa';
  } else {
    div_msg_novo.textContent = '';

    fetch('/usuarioInterno/cadastrar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionStorage.TOKEN_USUARIO || ''}`
      },
      body: JSON.stringify({
        loginServer: login,
        senhaServer: senha,
        fkEmpresaServer: fkEmpresa
      })
    }).then(function (resposta) {
      if (resposta.ok) {
        fecharPopups();
        listarUsuarios();
      } else {
        resposta.text().then(function (texto) {
          div_msg_novo.textContent = texto || 'Erro ao criar login';
        });
      }
    }).catch(function (erro) {
      console.log(erro);
      div_msg_novo.textContent = 'Erro ao criar login';
    });
  }
}

async function salvarLogin() {
  if (!usuarioSelecionado || btn_salvar_editar.disabled) {
    return;
  }

  let login = input_login_editar.value.trim();
  let senha = input_senha_editar.value;
  let confirmar = input_confirmar_editar.value;
  let fkEmpresa = select_sala_editar.value;

  if (!/^.+@.+\.com$/.test(login)) {
    div_msg_editar.textContent = 'Informe um e-mail terminado em .com';
    return;
  }
  if (senha !== '' && senha.length < 8) {
    div_msg_editar.textContent = 'A senha precisa ter pelo menos 8 caracteres';
    return;
  }
  if (senha !== confirmar) {
    div_msg_editar.textContent = 'As senhas não coincidem';
    return;
  }
  if (!fkEmpresa) {
    div_msg_editar.textContent = 'Selecione uma empresa';
    return;
  }

  div_msg_editar.textContent = '';
  btn_salvar_editar.disabled = true;
  try {
    await alterarUsuario('editar', 'PUT', { loginServer: login, senhaServer: senha, fkEmpresaServer: fkEmpresa });
    if (usuarioSelecionado.idUsuario === Number(sessionStorage.ID_USUARIO)) {
      sessionStorage.EMAIL_USUARIO = login;
      if (fkEmpresa !== sessionStorage.FK_EMPRESA) {
        sessionStorage.FK_EMPRESA = fkEmpresa;
        carregarEmpresas();
      }
    }
  } catch (erro) {
    div_msg_editar.textContent = erro.message;
    return;
  } finally {
    btn_salvar_editar.disabled = false;
  }

  fecharPopups();
  listarUsuarios();
}

function pegarIniciais(nome) {
  let partes = nome.trim().split(/\s+/);
  if (partes.length > 1) {
    return partes[0][0] + partes[1][0];
  }
  return partes[0].slice(0, 2);
}

async function listarUsuarios() {
  let consulta = ++ultimaConsultaUsuarios;
  let token = sessionStorage.TOKEN_USUARIO;
  let idUsuarioLogado = Number(sessionStorage.ID_USUARIO);

  if (!token) {
    div_msg_lista.textContent = 'Entre para consultar os usuários.';
    return;
  }

  try {
    let resposta = await fetch('/usuarioInterno/listar', {
      cache: 'no-store',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!resposta.ok) {
      throw new Error('Erro ao listar usuários');
    }

    let usuarios = resposta.status === 204 ? [] : await resposta.json();
    if (consulta !== ultimaConsultaUsuarios) {
      return;
    }

    let linhas = usuarios.map(function (usuario) {
      let linha = modelo_usuario.content.cloneNode(true);
      linha.querySelector('.acesso-avatar').textContent = pegarIniciais(usuario.nome);
      linha.querySelector('b').textContent = usuario.nome;
      linha.querySelector('.acesso-voce').hidden = usuario.idUsuario !== idUsuarioLogado;
      linha.querySelector('.acesso-adm').hidden = usuario.cargo !== 'Dono';
      linha.querySelector('.acesso-empresa').textContent = usuario.nomeFantasia;
      let botaoEditar = linha.querySelector('button');

      if (sessionStorage.CARGO_USUARIO === 'Dono') {
        botaoEditar.addEventListener('click', function () {
          abrirEditarLogin(usuario);
        });
      } else {
        botaoEditar.remove();
      }
      return linha;
    });

    lista_usuarios.replaceChildren(...linhas);
    div_msg_lista.textContent = usuarios.length ? '' : 'Nenhum usuário encontrado.';
  } catch (erro) {
    if (consulta === ultimaConsultaUsuarios) {
      console.log(erro);
      div_msg_lista.textContent = 'Erro ao listar usuários.';
    }
  }
}

function excluirLogin() {
  if (!usuarioSelecionado || btn_excluir.hidden || btn_salvar_editar.disabled) {
    return;
  }

  login_excluir.textContent = usuarioSelecionado.login;
  div_msg_excluir.textContent = '';
  popup_editar_login.close();
  popup_excluir_login.showModal();
}

function cancelarExclusao(evento) {
  if (evento) {
    evento.preventDefault();
  }
  if (btn_confirmar_excluir.disabled) {
    return;
  }

  popup_excluir_login.close();
  popup_editar_login.showModal();
  btn_excluir.focus();
}

async function confirmarExclusao() {
  if (!popup_excluir_login.open || btn_confirmar_excluir.disabled) {
    return;
  }

  div_msg_excluir.textContent = '';
  btn_confirmar_excluir.disabled = true;
  try {
    await alterarUsuario('excluir', 'DELETE');
  } catch (erro) {
    div_msg_excluir.textContent = erro.message;
    return;
  } finally {
    btn_confirmar_excluir.disabled = false;
  }

  fecharPopups();
  listarUsuarios();
}

async function alterarUsuario(acao, metodo, dados) {
  let resposta = await fetch(`/usuarioInterno/${acao}/${usuarioSelecionado.idUsuario}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${sessionStorage.TOKEN_USUARIO || ''}`
    },
    body: JSON.stringify(dados)
  });

  if (!resposta.ok) {
    throw new Error(await resposta.text() || 'Erro ao alterar o login.');
  }
}
