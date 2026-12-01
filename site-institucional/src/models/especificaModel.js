var database = require("../database/config")

// Filtros - uma linha por sensor ativo de cada câmara (mesmo critério do "Meus locais")
// Câmara sem sensor ativo vem com idSensorAmbiente null. Traz a faixa ideal para os cards atuais.

function filtros(fkCliente, fkEmpresa) {
    var instrucaoSql = `
    select a.idAmbienteProcesso, a.nomePrincipal, a.nomeAuxiliar,
        a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax,
        s.idSensorAmbiente
    from empresa as e
        join endereco as en on en.fkEmpresa = e.idEmpresa
        join ambienteProcesso as a on a.fkEndereco = en.idEndereco
        left join sensorAmbiente as s on s.fkAmbienteProcesso = a.idAmbienteProcesso
            and s.dtRemocao is null
    where e.fkCliente = ${fkCliente} or e.idEmpresa = ${fkEmpresa}
    order by a.idAmbienteProcesso, s.idSensorAmbiente;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Kpi 1 - temperatura atual

function kpi1(fkSensorAmbiente, fkAmbienteProcesso) {
    var instrucaoSql = `
    select sensorTemperatura as 'Temperatura'
    from leituraSensor 
    join sensorAmbiente as sensorAmbiente on fkSensorAmbiente = idSensorAmbiente
    join sensorAmbiente as ambienteProcesso on leituraSensor.fkAmbienteProcesso = ambienteProcesso.fkAmbienteProcesso
    where leituraSensor.fkSensorAmbiente = ${fkSensorAmbiente} and leituraSensor.fkAmbienteProcesso = ${fkAmbienteProcesso}  order by dataHora desc LIMIT 1;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 2 - Umidade atual

function kpi2(fkSensorAmbiente, fkAmbienteProcesso) {
    var instrucaoSql = `
    select sensorUmidade as 'Umidade'
    from leituraSensor 
    join sensorAmbiente as sensorAmbiente on fkSensorAmbiente = idSensorAmbiente
    join sensorAmbiente as ambienteProcesso on leituraSensor.fkAmbienteProcesso = ambienteProcesso.fkAmbienteProcesso
    where leituraSensor.fkSensorAmbiente = ${fkSensorAmbiente} and leituraSensor.fkAmbienteProcesso = ${fkAmbienteProcesso}  order by dataHora desc LIMIT 1;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// kpi 4 - Quantidade de alertas

function kpi4(fkSensorAmbiente, fkAmbienteProcesso) {
    var instrucaoSql = `
    select
sum(
				case
					when l.sensorTemperatura < a.temperaturaMin or l.sensorTemperatura > a.temperaturaMax
					then 1
					else 0
				end
			)
			+ sum(
				case
					when l.sensorUmidade < a.umidadeMin or l.sensorUmidade > a.umidadeMax
					then 1
					else 0
				end
	) as 'Quantidade de alertas'
from leituraSensor as l
	join ambienteProcesso as a
		on l.fkAmbienteProcesso = a.idAmbienteProcesso
		where l.fkAmbienteProcesso = ${fkAmbienteProcesso} and l.fkSensorAmbiente = ${fkSensorAmbiente}
		and date(l.dataHora) >= curdate() - interval 1 day;
    `

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 5 - desvio de temperatura
// Uma linha por hora: a hora atual e as (horas - 1) anteriores, exatamente N horas.
// Horas sem leitura não aparecem; o front completa pelo campo 'DataHora'.

function kpi5(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        max(a.temperaturaMin) as 'Minimo',
        max(a.temperaturaMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= date_format(now() - interval ${horas - 1} hour, '%Y-%m-%d %H:00:00')
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 6 - desvio de umidade

function kpi6(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        max(a.umidadeMin) as 'Minimo',
        max(a.umidadeMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= date_format(now() - interval ${horas - 1} hour, '%Y-%m-%d %H:00:00')
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 5 - desvio de temperatura (período personalizado)
// Do início do dia 'inicio' até o fim do dia 'fim' (dias inteiros, igual ao filtro do front)

function kpi5Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        max(a.temperaturaMin) as 'Minimo',
        max(a.temperaturaMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 6 - desvio de umidade (período personalizado)

function kpi6Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        max(a.umidadeMin) as 'Minimo',
        max(a.umidadeMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Gráfico - temperatura e umidade por hora
// Uma linha por hora (mesmo período da KPI 5/6), com as duas faixas ideais do ambiente.
// Horas sem leitura não aparecem; o front posiciona pelo campo 'DataHora'.

function grafico(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        max(a.temperaturaMin) as 'TemperaturaMinima',
        max(a.temperaturaMax) as 'TemperaturaMaxima',
        max(a.umidadeMin) as 'UmidadeMinima',
        max(a.umidadeMax) as 'UmidadeMaxima'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= date_format(now() - interval ${horas - 1} hour, '%Y-%m-%d %H:00:00')
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Gráfico - temperatura e umidade por hora (período personalizado)

function graficoPeriodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var instrucaoSql = `
    select date_format(min(l.dataHora), '%H:00') as 'Horario',
        date_format(min(l.dataHora), '%Y-%m-%d %H:00') as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        max(a.temperaturaMin) as 'TemperaturaMinima',
        max(a.temperaturaMax) as 'TemperaturaMaxima',
        max(a.umidadeMin) as 'UmidadeMinima',
        max(a.umidadeMax) as 'UmidadeMaxima'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
    group by date_format(l.dataHora, '%Y-%m-%d %H')
    order by min(l.dataHora);`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Alertas recentes - cada leitura fora da faixa vira um alerta (temperatura e umidade separados)
// Compara o valor arredondado, o mesmo que aparece na tela. Só os 30 mais recentes;
// a coluna Total traz quantos alertas o período tem ao todo (para o card).

function alertas(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var instrucaoSql = `
    select Tipo, Valor, Minimo, Maximo, DataHora,
        count(*) over() as 'Total'
    from (
    select 'Temperatura' as 'Tipo',
        round(l.sensorTemperatura, 1) as 'Valor',
        a.temperaturaMin as 'Minimo',
        a.temperaturaMax as 'Maximo',
        date_format(l.dataHora, '%Y-%m-%d %H:%i:%s') as 'DataHora'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= date_format(now() - interval ${horas - 1} hour, '%Y-%m-%d %H:00:00')
        and (round(l.sensorTemperatura, 1) < a.temperaturaMin or round(l.sensorTemperatura, 1) > a.temperaturaMax)
    union all
    select 'Umidade' as 'Tipo',
        round(l.sensorUmidade, 1) as 'Valor',
        a.umidadeMin as 'Minimo',
        a.umidadeMax as 'Maximo',
        date_format(l.dataHora, '%Y-%m-%d %H:%i:%s') as 'DataHora'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= date_format(now() - interval ${horas - 1} hour, '%Y-%m-%d %H:00:00')
        and (round(l.sensorUmidade, 1) < a.umidadeMin or round(l.sensorUmidade, 1) > a.umidadeMax)
    ) as alerta
    order by DataHora desc
    limit 30;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Alertas recentes - leituras fora da faixa (período personalizado)

function alertasPeriodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var instrucaoSql = `
    select Tipo, Valor, Minimo, Maximo, DataHora,
        count(*) over() as 'Total'
    from (
    select 'Temperatura' as 'Tipo',
        round(l.sensorTemperatura, 1) as 'Valor',
        a.temperaturaMin as 'Minimo',
        a.temperaturaMax as 'Maximo',
        date_format(l.dataHora, '%Y-%m-%d %H:%i:%s') as 'DataHora'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
        and (round(l.sensorTemperatura, 1) < a.temperaturaMin or round(l.sensorTemperatura, 1) > a.temperaturaMax)
    union all
    select 'Umidade' as 'Tipo',
        round(l.sensorUmidade, 1) as 'Valor',
        a.umidadeMin as 'Minimo',
        a.umidadeMax as 'Maximo',
        date_format(l.dataHora, '%Y-%m-%d %H:%i:%s') as 'DataHora'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
        and (round(l.sensorUmidade, 1) < a.umidadeMin or round(l.sensorUmidade, 1) > a.umidadeMax)
    ) as alerta
    order by DataHora desc
    limit 30;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Última leitura - horário da leitura mais recente do sensor (status no topo da dashboard)

function ultimaLeitura(fkSensorAmbiente, fkAmbienteProcesso) {
    var instrucaoSql = `
    select date_format(l.dataHora, '%H:%i') as 'Hora',
        date_format(l.dataHora, '%d/%m %H:%i') as 'DataHora',
        timestampdiff(second, l.dataHora, now()) as 'SegundosDesdeLeitura'
    from leituraSensor as l
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
    order by l.dataHora desc
    limit 1;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function leituraAtual(fkSensorAmbiente, fkAmbienteProcesso) {
    var instrucaoSql = `
    select l.sensorTemperatura as 'Temperatura',
        l.sensorUmidade as 'Umidade',
        date_format(l.dataHora, '%H:%i') as 'Horario',
        date_format(l.dataHora, '%Y-%m-%d %H:%i:%s') as 'DataHora',
        timestampdiff(minute, l.dataHora, now()) as 'MinutosAtras',
        a.temperaturaMin as 'TemperaturaMin',
        a.temperaturaMax as 'TemperaturaMax',
        a.umidadeMin as 'UmidadeMin',
        a.umidadeMax as 'UmidadeMax'
    from leituraSensor as l
    join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
    order by l.dataHora desc
    limit 1;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function alertaUltimasLeituras(fkCliente, fkEmpresa) {
    var instrucaoSql = `
    select idAmbienteProcesso, idSensorAmbiente,
        max(fora) as 'ForaDaFaixa',
        date_format(max(case when fora = 1 then dataHora end), '%Y-%m-%d %H:%i:%s') as 'UltimaForaFaixa'
    from (
        select a.idAmbienteProcesso, l.fkSensorAmbiente as idSensorAmbiente, l.dataHora,
            case when l.sensorTemperatura < a.temperaturaMin or l.sensorTemperatura > a.temperaturaMax
                    or l.sensorUmidade < a.umidadeMin or l.sensorUmidade > a.umidadeMax
                then 1 else 0 end as fora,
            row_number() over (partition by l.fkSensorAmbiente, l.fkAmbienteProcesso order by l.dataHora desc) as posicao
        from leituraSensor as l
            join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
            join endereco as en on a.fkEndereco = en.idEndereco
            join empresa as e on en.fkEmpresa = e.idEmpresa
        where e.fkCliente = ${fkCliente} or e.idEmpresa = ${fkEmpresa}
    ) as ultimas
    where posicao <= 3
    group by idAmbienteProcesso, idSensorAmbiente;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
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
