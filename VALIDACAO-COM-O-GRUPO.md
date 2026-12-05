# Validação com o grupo ao final das tarefas

## Autoexclusão de Funcionário

**Decisão pendente.** Um Funcionário deve poder excluir a própria conta?

Hoje, o sistema bloqueia a exclusão da própria conta para ambos os cargos. O Dono pode excluir contas de Funcionários da mesma empresa.

Se o grupo aprovar a autoexclusão de Funcionário, validar estes casos:

- O Funcionário consegue excluir a própria conta e perde o acesso.
- O Funcionário continua impedido de excluir a conta de um colega ou do Dono.
- O Dono continua conseguindo excluir contas de Funcionários da mesma empresa, e a conta do Dono segue protegida contra exclusão por esse fluxo.

## Empresa vinculada à conta do Dono

**Decisão pendente.** Confirmar com o grupo qual empresa a conta de Dono usada no teste deve administrar e qual empresa deve aparecer por padrão no formulário **Novo login**.

No banco local, a conta de Dono de ID `2` abre o formulário com **Queijaria Serra Azul** selecionada (`usuario.fkEmpresa = 1`). O cadastro é permitido em **Laticínios Vale Verde**, que tem o mesmo `fkCliente` da conta (`2`).

Depois de confirmar o vínculo correto, validar se o formulário seleciona a empresa esperada, se o Dono consegue cadastrar nela e se o servidor retorna `403` para uma empresa de outro cliente.
