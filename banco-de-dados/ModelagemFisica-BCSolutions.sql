create database BlueCheeseSol;

use BlueCheeseSol;

-- Usuario dat-acqu-ino
create user 'user_ino'@'localhost' identified by 'Urubu@100';
-- create user 'user_ino'@'%' identified by 'Urubu@100'; -- comando deve ser copiado na VM
grant insert on BlueCheeseSol.* to 'user_ino'@'localhost';

-- Usuario web-data-viz
create user 'user_dataViz'@'localhost' identified by 'Urubu@300';

-- create user 'user_dataViz'@'%' identified by 'Urubu@300'; -- comando deve ser copiado na VM
grant insert, select, update, delete on BlueCheeseSol.* to 'user_dataViz'@'localhost';

-- Usuario web-data-viz dono
create user 'user_dataViz_dono'@'localhost' identified by 'Urubu@600';

-- create user 'user_dataViz'@'%' identified by 'Urubu@300'; -- comando deve ser copiado na VM
grant insert, select, update, delete on BlueCheeseSol.* to 'user_dataViz_dono'@'localhost';

-- comando para salvar as mudanças de usuario
flush privileges;

-- verifica se a permissão foi salva
show grants for 'user_ino'@'localhost';
show grants for 'user_dataViz'@'localhost';
show grants for 'user_dataViz_dono'@'localhost';


create table cliente (
idCliente int primary key auto_increment,
nome varchar(60) not null,
cpf char(14) not null unique,
email varchar(100) not null unique,
	constraint chkEmail check (email like'%@%'),
numeroCelular char(11)
);

insert into cliente (nome, cpf, email, numeroCelular) values
('Guilherme Breda', '123.456.789-01', 'guilherme@email.com', '11987654321'),
('Fernanda Souza', '234.567.890-12', 'fernanda@laticiniosvale.com.br', '11976543210'),
('Rafael Moreira', '345.678.901-23', 'rafael.moreira@fazendaazul.com.br', '19965432109');

create table empresa (
idEmpresa int primary key auto_increment,
nomeFantasia varchar(50) not null,
cnpj varchar(25) unique not null,
fkCliente int not null,
	constraint fkEmpresa_cliente foreign key (fkCliente) references cliente(idCliente)
);

insert into empresa (nomeFantasia, cnpj, fkCliente) values
('Queijaria Serra Azul', '12345678000190', 1),
('Laticínios Vale Verde', '23456789000101', 2),
('Fazenda Azul Gourmet', '34567890000112', 3);

create table endereco (
idEndereco int primary key auto_increment,
logradouro varchar(80) not null,
numero varchar(10),
bairro varchar(50) not null,
cidade varchar(45) not null,
estado char(2) not null,
cep char(8) not null,
fkEmpresa int not null,
	constraint fkEndereco_empresa foreign key (fkEmpresa) references empresa(idEmpresa)
);

insert into endereco (logradouro, numero, bairro, cidade, estado, cep, fkEmpresa) values
('Estrada do Queijo', '1500', 'Zona Rural', 'Cunha', 'SP', '12530000', 1),
('Rua das Acácias', '230', 'Centro', 'Poços de Caldas', 'MG', '37701000', 2),
('Rodovia SP-340 km 12', 's/n', 'Zona Rural', 'Mogi Mirim', 'SP', '13800000', 3);

create table ambienteProcesso (
idAmbienteProcesso int primary key auto_increment,
nomePrincipal varchar(45) not null,
nomeAuxiliar varchar(45),
descricao varchar(100),
temperaturaMin decimal(6,2) not null,
temperaturaMax decimal(6,2) not null,
umidadeMin int not null,
umidadeMax int not null,
fkEndereco int not null,
	constraint fkAmbienteProcesso_endereco foreign key (fkEndereco) references endereco(idEndereco)
);

insert into ambienteProcesso (nomePrincipal, temperaturaMin, temperaturaMax, umidadeMin, umidadeMax, fkEndereco) values
('Câmara de Maturação 1', 8.00, 12.00, 85, 95, 1),
('Câmara de Maturação 2', 6.00, 10.00, 90, 98, 1),
('Câmara de Maturação 3', 8.00, 12.00, 85, 95, 1);

create table usuario (
idUsuario int auto_increment,
login varchar(45) not null unique,
senha varchar(45) not null,
cargo varchar(11) not null default 'Funcionario',
fkCliente int not null,
fkEmpresa int,
constraint chkLogin check (login like '%_@_%.com'),
constraint chkCargo check (cargo IN ('Dono', 'Funcionario')),
constraint fkUsuario_cliente foreign key (fkCliente) references cliente(idCliente),
constraint fkUsuario_empresa foreign key (fkEmpresa) references empresa(idEmpresa),
primary key (idUsuario,fkCliente,fkEmpresa)
);

insert into usuario (login, senha, cargo, fkCliente, fkEmpresa) values
('guilherme@email.com', 'Guilherme@21', 'Dono', 1, 1),
('fernanda.souza@email.com', 'Senha@456', 'Dono', 2, 2),
('rafael.moreira@email.com', 'Senha@789', 'Dono', 3, 1);

select * from usuario;
 
create table modeloSensor (
idSensor int primary key auto_increment,
nome varchar(45),
descricao varchar(100)
);

insert into modeloSensor (nome, descricao) values
('DHT11', 'Sensor de umidade e temperatura');

create table sensorAmbiente (
idSensorAmbiente int auto_increment,
dtInstalacao datetime default current_timestamp,
dtRemocao datetime, 
fkAmbienteProcesso int not null,
	constraint fkSensorAmbiente_ambienteProcesso foreign key (fkAmbienteProcesso) references ambienteProcesso(idAmbienteProcesso),
fkSensor int not null,
	constraint fkSensorAmbiente_sensor foreign key (fkSensor) references modeloSensor(idSensor),
primary key (idSensorAmbiente, fkSensor, fkAmbienteProcesso)
) auto_increment=1;

insert into sensorAmbiente (fkAmbienteProcesso, fkSensor) values
(1, 1),
(2, 1),
(3, 1);

CREATE TABLE leituraSensor (
    idLeituraSensor INT AUTO_INCREMENT,
    sensorUmidade FLOAT,
    sensorTemperatura FLOAT,
    dataHora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fkSensorAmbiente INT NOT NULL,
    fkSensor INT NOT NULL,
    fkAmbienteProcesso INT NOT NULL,
    CONSTRAINT fkLeituraSensor_SensorAmbiente
        FOREIGN KEY (fkSensorAmbiente, fkSensor, fkAmbienteProcesso)
        REFERENCES sensorAmbiente(idSensorAmbiente, fkSensor, fkAmbienteProcesso),
    PRIMARY KEY (idLeituraSensor, fkSensorAmbiente, fkSensor, fkAmbienteProcesso)
);

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso) values
(91.5, 10.2, now() - interval 23 hour, 1, 1, 1),
(92.0, 10.4, now() - interval 20 hour, 1, 1, 1),
(90.8, 10.9, now() - interval 16 hour, 1, 1, 1),
(93.1, 11.3, now() - interval 12 hour, 1, 1, 1),
(92.4, 10.7, now() - interval 8 hour, 1, 1, 1),
(91.9, 10.1, now() - interval 4 hour, 1, 1, 1),
(92.7, 10.5, now() - interval 2 hour, 1, 1, 1),
(93.0, 10.8, now() - interval 50 minute, 1, 1, 1),
(92.2, 10.6, now() - interval 30 minute, 1, 1, 1),
(91.8, 10.3, now() - interval 10 minute, 1, 1, 1),
(92.5, 10.4, now() - interval 5 minute, 1, 1, 1),
(92.1, 10.5, now() - interval 90 second, 1, 1, 1),
(92.3, 10.7, now() - interval 45 second, 1, 1, 1),
(92.6, 10.6, now() - interval 10 second, 1, 1, 1);

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso) values
(180, 99, now() - interval 1 hour, 1, 1, 1);

select * from leituraSensor;

-- Selects dashboard

-- Primeira KPI: Temperatura Atual
select sensorTemperatura as 'Temperatura',
	case
		when sensorTemperatura between 8 and 12 then 'Dentro da faixa'
        else 'Fora da faixa'
	end as 'Temperatura Atual'
from leituraSensor;


-- Segunda KPI: Umidade Atual
select sensorUmidade as 'Umidade',
	case
		when sensorUmidade between 90 and 98 then 'Dentro da faixa'
        else 'Fora da faixa'
	end as 'Umidade Atual'
from leituraSensor;


-- Terceira KPI: Tempo na Faixa Ideal
select
	round(
		(
			sum(
				case
					when l.sensorTemperatura between a.temperaturaMin and a.temperaturaMax
					then 1
					else 0
				end
			)
			+ sum(
				case
					when l.sensorUmidade between a.umidadeMin and a.umidadeMax
					then 1
					else 0
				end
			)
		) * 100.0 / (count(*) * 2), 1
	) as 'Tempo na Faixa Ideal (%)'
from leituraSensor as l
	join ambienteProcesso as a
		on l.fkAmbienteProcesso = a.idAmbienteProcesso
        where l.fkAmbienteProcesso = 1;
        
        
-- Quarta KPI quantidade de alertas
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
		where l.fkAmbienteProcesso = 1
		and date(l.dataHora) >= curdate() - interval 1 day;


-- Gráfico de Temperatura por hora (últimas 24 horas)
select
	date_format(dataHora, '%d/%m %H:%i:%s') as 'Horário',
    round(avg(sensorTemperatura), 1) as 'Temperatura'
from leituraSensor
where fkAmbienteProcesso = 1
	and dataHora >= curdate() - interval 24 hour
group by date_format(dataHora, '%d/%m %H:%i:%s')
order by min(dataHora);

-- Gráfico de Umidade por hora (últimas 24 horas)
select
	date_format(dataHora, '%d/%m %H:%i:%s') as 'Horário',
    round(avg(sensorUmidade), 1) as 'Umidade'
from leituraSensor
where fkAmbienteProcesso = 1
	and dataHora >= curdate() - interval 24 hour
group by date_format(dataHora, '%d/%m %H:%i:%s')
order by min(dataHora);


-- Alertas recentes para queijo gorgonzola

select 	
	case 
		when l.sensorUmidade between 85 and 95 then 'Normal'
		when l.sensorUmidade between 83 and 97 then 'Atenção'
		else 'Crítico'
	end as 'Alertas Recentes de Umidade',
	case 
		when l.sensorTemperatura between 6 and 8 then 'Normal'
		when l.sensorTemperatura between 1 and 13 then 'Atenção'
		else 'Crítico'
	end as 'Alertas Recentes de Temperatura'
from leituraSensor as l
where fkAmbienteProcesso = 1
order by l.dataHora desc
limit 10;

-- Selects meus locais

-- Lista empresas, endereço e ambientes do cliente (left join mantém endereço sem ambiente)
select e.nomeFantasia, e.cnpj, en.*, a.nomePrincipal
from empresa as e
	join endereco as en
		on en.fkEmpresa = e.idEmpresa
	left join ambienteProcesso as a
		on a.fkEndereco = en.idEndereco
where e.fkCliente = 1
order by e.nomeFantasia;

-- Editar empresa
update empresa set nomeFantasia = 'Queijaria Serra Azul', cnpj = '12345678000190'
where idEmpresa = 1;

-- Editar endereço
update endereco set logradouro = 'Estrada do Queijo', numero = '1500', bairro = 'Zona Rural',
	cidade = 'Cunha', estado = 'SP', cep = '12530000'
where idEndereco = 1;

-- Cadastrar ambiente no endereço
insert into ambienteProcesso (nomePrincipal, nomeAuxiliar, descricao, temperaturaMin, temperaturaMax, umidadeMin, umidadeMax, fkEndereco) values
('Câmara de Maturação 4', 'Câmara Fria D', 'Gorgonzola, 8 a 12 °C', 8.00, 12.00, 85, 95, 1);
    

-- Views usadas pela Dashboard Geral. O site filtra por fkEmpresa (view não recebe parâmetro).
-- Requer MySQL 8 (LEAD() OVER).

-- Empresa e endereço
create or replace view vw_dashGeral_local as
select e.idEmpresa as fkEmpresa, e.nomeFantasia,
  en.logradouro, en.numero, en.bairro, en.cidade, en.estado
from empresa as e
  left join endereco as en on en.fkEmpresa = e.idEmpresa;

-- Câmaras (ambientes) de cada empresa
create or replace view vw_dashGeral_camaras as
select en.fkEmpresa, a.idAmbienteProcesso, a.nomePrincipal, a.nomeAuxiliar,
  a.temperaturaMin, a.temperaturaMax, a.umidadeMin, a.umidadeMax
from ambienteProcesso as a
  join endereco as en on a.fkEndereco = en.idEndereco;

-- Sensores ativos com a última leitura e minutos seguidos fora da faixa
create or replace view vw_dashGeral_sensores as
select en.fkEmpresa, s.idSensorAmbiente, s.fkAmbienteProcesso,
  ul.sensorTemperatura, ul.sensorUmidade,
  date_format(ul.dataHora, '%H:%i') as horaLeitura,
  timestampdiff(second, ul.dataHora, now()) as segundosDesdeLeitura,
  coalesce(timestampdiff(minute, (
    select min(l.dataHora) from leituraSensor as l
    where l.fkSensorAmbiente = s.idSensorAmbiente
      and l.dataHora > coalesce((
        select max(l2.dataHora) from leituraSensor as l2
        where l2.fkSensorAmbiente = s.idSensorAmbiente
          and l2.sensorTemperatura between a.temperaturaMin and a.temperaturaMax
          and l2.sensorUmidade between a.umidadeMin and a.umidadeMax
      ), '1000-01-01')
  ), now()), 0) as minutosForaAgora
from sensorAmbiente as s
  join ambienteProcesso as a on s.fkAmbienteProcesso = a.idAmbienteProcesso
  join endereco as en on a.fkEndereco = en.idEndereco
  left join leituraSensor as ul on ul.idLeituraSensor = (
    select l.idLeituraSensor from leituraSensor as l
    where l.fkSensorAmbiente = s.idSensorAmbiente
    order by l.dataHora desc, l.idLeituraSensor desc
    limit 1
  )
where s.dtRemocao is null;

-- Minutos fora da faixa hoje e ontem por sensor.
-- Cada leitura vale até a próxima, no máximo 120 s (LIMITE_SEM_DADOS do model).
create or replace view vw_dashGeral_tempoFora as
select fkEmpresa, idSensorAmbiente,
  round(sum(case when fora = 1 and dataHora >= curdate() then duracao else 0 end) / 60) as minutosForaHoje,
  round(sum(case when fora = 1 and dataHora < curdate() then duracao else 0 end) / 60) as minutosForaOntem
from (
  select en.fkEmpresa, l.fkSensorAmbiente as idSensorAmbiente, l.dataHora,
    case
      when l.sensorTemperatura not between a.temperaturaMin and a.temperaturaMax
        or l.sensorUmidade not between a.umidadeMin and a.umidadeMax
      then 1 else 0
    end as fora,
    least(
      timestampdiff(second, l.dataHora,
        coalesce(lead(l.dataHora) over (partition by l.fkSensorAmbiente order by l.dataHora), now())),
      120
    ) as duracao
  from leituraSensor as l
    join ambienteProcesso as a on l.fkAmbienteProcesso = a.idAmbienteProcesso
    join endereco as en on a.fkEndereco = en.idEndereco
  where l.dataHora >= curdate() - interval 1 day
) as leituras
group by fkEmpresa, idSensorAmbiente;

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso) values
(94.0, 8.0, now() - interval 10 minute, 2, 1, 2),
(94.5, 8.4, now() - interval 5 minute, 2, 1, 2),
(94.2, 16.0, now(), 2, 1, 2);

insert into sensorAmbiente (fkAmbienteProcesso, fkSensor) values
(4, 1);

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso)
with recursive passo (n) as (
	select 1
	union all
	select n + 1 from passo where n < 288
)
select round(94 + 2.5 * sin(2 * pi() * unix_timestamp(now() - interval (n * 5 + 10) minute) / 25200 + 2) + (rand() - 0.5) * 0.6, 1),
	round(8 + 1.0 * sin(2 * pi() * unix_timestamp(now() - interval (n * 5 + 10) minute) / 18000) + (rand() - 0.5) * 0.3, 1),
	now() - interval (n * 5 + 10) minute, s.idSensorAmbiente, s.fkSensor, s.fkAmbienteProcesso
from passo
	join sensorAmbiente as s on s.fkAmbienteProcesso = 2 and s.dtRemocao is null;

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso)
with recursive passo (n) as (
	select 1
	union all
	select n + 1 from passo where n < 288
)
select round(90 + 3 * sin(2 * pi() * unix_timestamp(now() - interval n * 5 minute) / 28800 + 1) + (rand() - 0.5) * 0.6, 1),
	round(10 + 1.2 * sin(2 * pi() * unix_timestamp(now() - interval n * 5 minute) / 21600) + (rand() - 0.5) * 0.3, 1),
	now() - interval n * 5 minute, s.idSensorAmbiente, s.fkSensor, s.fkAmbienteProcesso
from passo
	join sensorAmbiente as s on s.fkAmbienteProcesso = 3 and s.dtRemocao is null;

insert into leituraSensor (sensorUmidade, sensorTemperatura, dataHora, fkSensorAmbiente, fkSensor, fkAmbienteProcesso)
with recursive passo (n) as (
	select 1
	union all
	select n + 1 from passo where n < 288
)
select round(91.5 - 1.5 * sin(2 * pi() * unix_timestamp(now() - interval n * 5 minute) / 2400) + (rand() - 0.5) * 0.6, 1),
	round(9.8 + 0.7 * sin(2 * pi() * unix_timestamp(now() - interval n * 5 minute) / 2400) + (rand() - 0.5) * 0.2, 1),
	now() - interval n * 5 minute, s.idSensorAmbiente, s.fkSensor, s.fkAmbienteProcesso
from passo
	join sensorAmbiente as s on s.fkAmbienteProcesso = 4 and s.dtRemocao is null;
