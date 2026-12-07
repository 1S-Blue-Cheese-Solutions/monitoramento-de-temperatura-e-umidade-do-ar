var database = require("../database/config")
var { EMPRESA_VISIVEL } = require("./permissaoModel");

// Filtros - uma linha por sensor ativo de cada câmara (mesmo critério do "Meus locais")
// Câmara sem sensor ativo vem com idSensorAmbiente null. Traz a faixa ideal para os cards atuais.
// Dono: câmaras das empresas do cliente dele; Funcionario: só as da empresa dele

function filtros(idUsuario) {
    var instrucaoSql = `
    select a.idAmbienteProcesso, a.nomePrincipal, a.nomeAuxiliar,
        a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax,
        s.idSensorAmbiente
    from usuario as solicitante
        join empresa as e on ${EMPRESA_VISIVEL}
        join endereco as en on en.fkEmpresa = e.idEmpresa
        join ambienteProcesso as a on a.fkEndereco = en.idEndereco
        left join sensorAmbiente as s on s.fkAmbienteProcesso = a.idAmbienteProcesso
            and s.dtRemocao is null
    where solicitante.idUsuario = ?
    order by a.idAmbienteProcesso, s.idSensorAmbiente;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [idUsuario]);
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
					when round(l.sensorTemperatura, 1) < a.temperaturaMin or round(l.sensorTemperatura, 1) > a.temperaturaMax
					then 1
					else 0
				end
			)
			+ sum(
				case
					when round(l.sensorUmidade, 1) < a.umidadeMin or round(l.sensorUmidade, 1) > a.umidadeMax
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

function segundosDoIntervalo(horas) {
    return Math.round(horas * 3600 / 360);
}

function segundosDoIntervaloPeriodo(inicio, fim) {
    var dias = Math.round((new Date(fim) - new Date(inicio)) / 86400000) + 1;
    return dias <= 1 ? 240 : 3600;
}

function inicioDoPeriodo(horas) {
    var segundos = segundosDoIntervalo(horas);
    return `from_unixtime(floor(unix_timestamp(now() - interval ${horas} hour) / ${segundos}) * ${segundos})`;
}

function intervaloDaLeitura(segundos) {
    return `date_format(from_unixtime(floor(unix_timestamp(l.dataHora) / ${segundos}) * ${segundos}), '%Y-%m-%d %H:%i')`;
}

// KPI 5 - desvio de temperatura
// Uma linha por intervalo com leitura (360 por período): média, menor e maior valor (arredondados como na tela).
// Intervalos sem leitura não aparecem; o front posiciona pelo campo 'DataHora'.

function kpi5(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var intervalo = intervaloDaLeitura(segundosDoIntervalo(horas));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(min(l.sensorTemperatura), 1) as 'TemperaturaMenor',
        round(max(l.sensorTemperatura), 1) as 'TemperaturaMaior',
        max(a.temperaturaMin) as 'Minimo',
        max(a.temperaturaMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= ${inicioDoPeriodo(horas)}
    group by ${intervalo}
    order by ${intervalo};`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 6 - desvio de umidade

function kpi6(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var intervalo = intervaloDaLeitura(segundosDoIntervalo(horas));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        round(min(l.sensorUmidade), 1) as 'UmidadeMenor',
        round(max(l.sensorUmidade), 1) as 'UmidadeMaior',
        max(a.umidadeMin) as 'Minimo',
        max(a.umidadeMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= ${inicioDoPeriodo(horas)}
    group by ${intervalo}
    order by ${intervalo};`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 5 - desvio de temperatura (período personalizado)
// Do início do dia 'inicio' até o fim do dia 'fim' (dias inteiros, igual ao filtro do front)

function kpi5Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var intervalo = intervaloDaLeitura(segundosDoIntervaloPeriodo(inicio, fim));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(min(l.sensorTemperatura), 1) as 'TemperaturaMenor',
        round(max(l.sensorTemperatura), 1) as 'TemperaturaMaior',
        max(a.temperaturaMin) as 'Minimo',
        max(a.temperaturaMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
    group by ${intervalo}
    order by ${intervalo};`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// KPI 6 - desvio de umidade (período personalizado)

function kpi6Periodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var intervalo = intervaloDaLeitura(segundosDoIntervaloPeriodo(inicio, fim));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        round(min(l.sensorUmidade), 1) as 'UmidadeMenor',
        round(max(l.sensorUmidade), 1) as 'UmidadeMaior',
        max(a.umidadeMin) as 'Minimo',
        max(a.umidadeMax) as 'Maximo'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= '${inicio}'
        and l.dataHora < '${fim}' + interval 1 day
    group by ${intervalo}
    order by ${intervalo};`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Gráfico - temperatura e umidade por intervalo (mesmo período e intervalos da KPI 5/6),
// com as duas faixas ideais do ambiente. Intervalos sem leitura não aparecem.

function grafico(fkSensorAmbiente, fkAmbienteProcesso, horas) {
    var intervalo = intervaloDaLeitura(segundosDoIntervalo(horas));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(min(l.sensorTemperatura), 1) as 'TemperaturaMenor',
        round(max(l.sensorTemperatura), 1) as 'TemperaturaMaior',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        round(min(l.sensorUmidade), 1) as 'UmidadeMenor',
        round(max(l.sensorUmidade), 1) as 'UmidadeMaior',
        max(a.temperaturaMin) as 'TemperaturaMinima',
        max(a.temperaturaMax) as 'TemperaturaMaxima',
        max(a.umidadeMin) as 'UmidadeMinima',
        max(a.umidadeMax) as 'UmidadeMaxima'
    from leituraSensor as l
        join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    where l.fkAmbienteProcesso = ${fkAmbienteProcesso}
        and l.fkSensorAmbiente = ${fkSensorAmbiente}
        and l.dataHora >= ${inicioDoPeriodo(horas)}
    group by ${intervalo}
    order by ${intervalo};`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Gráfico - temperatura e umidade por intervalo (período personalizado)

function graficoPeriodo(fkSensorAmbiente, fkAmbienteProcesso, inicio, fim) {
    var intervalo = intervaloDaLeitura(segundosDoIntervaloPeriodo(inicio, fim));
    var instrucaoSql = `
    select ${intervalo} as 'DataHora',
        round(avg(l.sensorTemperatura), 1) as 'Temperatura',
        round(min(l.sensorTemperatura), 1) as 'TemperaturaMenor',
        round(max(l.sensorTemperatura), 1) as 'TemperaturaMaior',
        round(avg(l.sensorUmidade), 1) as 'Umidade',
        round(min(l.sensorUmidade), 1) as 'UmidadeMenor',
        round(max(l.sensorUmidade), 1) as 'UmidadeMaior',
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
    group by ${intervalo}
    order by ${intervalo};`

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
        and l.dataHora >= ${inicioDoPeriodo(horas)}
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
        and l.dataHora >= ${inicioDoPeriodo(horas)}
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

function alertaUltimasLeituras(idUsuario) {
    var instrucaoSql = `
    select idAmbienteProcesso, idSensorAmbiente,
        max(fora) as 'ForaDaFaixa',
        date_format(max(case when fora = 1 then dataHora end), '%Y-%m-%d %H:%i:%s') as 'UltimaForaFaixa'
    from (
        select a.idAmbienteProcesso, l.fkSensorAmbiente as idSensorAmbiente, l.dataHora,
            case when round(l.sensorTemperatura, 1) < a.temperaturaMin or round(l.sensorTemperatura, 1) > a.temperaturaMax
                    or round(l.sensorUmidade, 1) < a.umidadeMin or round(l.sensorUmidade, 1) > a.umidadeMax
                then 1 else 0 end as fora,
            row_number() over (partition by l.fkSensorAmbiente, l.fkAmbienteProcesso order by l.dataHora desc) as posicao
        from leituraSensor as l
            join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
            join endereco as en on a.fkEndereco = en.idEndereco
            join empresa as e on en.fkEmpresa = e.idEmpresa
            join usuario as solicitante on solicitante.idUsuario = ?
        where ${EMPRESA_VISIVEL}
    ) as ultimas
    where posicao <= 3
    group by idAmbienteProcesso, idSensorAmbiente;`

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [idUsuario]);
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
