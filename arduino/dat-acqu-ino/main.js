// importa os bibliotecas necessários
const serialport = require('serialport');
const express = require('express');
const mysql = require('mysql2');
const dotenv = require('dotenv');

// Define o arquivo com base na variável NODE_ENV
const envFile = process.env.NODE_ENV === 'dev' ? '.env.dev' : '.env';
dotenv.config({ path: envFile });

// Definindo as variavéis do projeto
const HOST_BD = process.env.HOST_BD;
const USER_BD = process.env.USER_BD;
const PASSWORD_BD = process.env.PASSWORD_BD;
const DATABASE_BD = process.env.DATABASE_BD;
const PORT = process.env.PORT;

// constantes para configurações
const SERIAL_BAUD_RATE = 9600;
const SERVIDOR_PORTA = 3300;

// habilita ou desabilita a inserção de dados no banco de dados
const HABILITAR_OPERACAO_INSERIR = true;

const INTERVALO_INSERCAO_MS = 10000;
let ultimaInsercao = 0;

// função para comunicação serial
const serial = async (
    valoresSensorUmidade,
    valoresSensorTemp,
    valoresSala2Umidade,
    valoresSala2Temperatura,
) => {

    // conexão com o banco de dados MySQL
    let poolBancoDados = mysql.createPool(
        {
            host: HOST_BD,
            user: USER_BD,
            password: PASSWORD_BD,
            database: DATABASE_BD,
            port: PORT
        }
    ).promise();

    // lista as portas seriais disponíveis e procura pelo Arduino
    const portas = await serialport.SerialPort.list();
    const portaArduino = portas.find((porta) => porta.vendorId == 2341 && porta.productId == 43);
    if (!portaArduino) {
        throw new Error('O arduino não foi encontrado em nenhuma porta serial');
    }

    // configura a porta serial com o baud rate especificado
    const arduino = new serialport.SerialPort(
        {
            path: portaArduino.path,
            baudRate: SERIAL_BAUD_RATE
        }
    );

    // evento quando a porta serial é aberta
    arduino.on('open', () => {
        console.log(`A leitura do arduino foi iniciada na porta ${portaArduino.path} utilizando Baud Rate de ${SERIAL_BAUD_RATE}`);
    });

    // processa os dados recebidos do Arduino
    arduino.pipe(new serialport.ReadlineParser({ delimiter: '\r\n' })).on('data', async (data) => {
        console.log(data);
        const valores = data.split(';');
        const sensorAnalogicoUmidade = parseFloat(valores[0]);
        const sensorAnalogicoTemp = parseFloat(valores[1]);

        if (isNaN(sensorAnalogicoUmidade) || isNaN(sensorAnalogicoTemp)) {
            return;
        }

        // Câmaras 2 e 3: partem da leitura real e aplicam um ajuste fixo para ficar na faixa ideal
        // (a sala onde o sensor fica está em temperatura ambiente, longe da faixa de maturação).
        // A câmara 1 continua com a leitura real, para mostrar os dados fora da faixa e os alertas.
        const SALA_2_TEMPERATURA = Number((sensorAnalogicoTemp - 14).toFixed(1));
        const SALA_2_UMIDADE = Number((sensorAnalogicoUmidade + 32).toFixed(1));
        const SALA_3_TEMPERATURA = Number((sensorAnalogicoTemp - 12).toFixed(1));
        const SALA_3_UMIDADE = Number((sensorAnalogicoUmidade + 35).toFixed(1));

        // armazena os valores dos sensores nos arrays correspondentes
        valoresSensorUmidade.push(sensorAnalogicoUmidade);
        valoresSensorTemp.push(sensorAnalogicoTemp);
        valoresSala2Umidade.push(SALA_2_UMIDADE);
        valoresSala2Temperatura.push(SALA_2_TEMPERATURA);

        // insere os dados no banco de dados (se habilitado)
        if (HABILITAR_OPERACAO_INSERIR && Date.now() - ultimaInsercao >= INTERVALO_INSERCAO_MS) {
            ultimaInsercao = Date.now();

            await poolBancoDados.execute(
                'INSERT INTO leituraSensor (sensorUmidade, sensorTemperatura, fkSensorAmbiente, fkAmbienteProcesso, fkSensor) VALUES (?, ?, 1, 1, 1)',
                [sensorAnalogicoUmidade, sensorAnalogicoTemp]
            );
            console.log("Valores da Câmara 1: ", sensorAnalogicoUmidade + ", " + sensorAnalogicoTemp);

            await poolBancoDados.execute(
                'INSERT INTO leituraSensor (sensorUmidade, sensorTemperatura, fkSensorAmbiente, fkAmbienteProcesso, fkSensor) VALUES (?, ?, 2, 2, 1)',
                [SALA_2_UMIDADE, SALA_2_TEMPERATURA]
            );
            console.log("Valores da Câmara 2: ", SALA_2_UMIDADE + ", " + SALA_2_TEMPERATURA);

            await poolBancoDados.execute(
                'INSERT INTO leituraSensor (sensorUmidade, sensorTemperatura, fkSensorAmbiente, fkAmbienteProcesso, fkSensor) VALUES (?, ?, 3, 3, 1)',
                [SALA_3_UMIDADE, SALA_3_TEMPERATURA]
            );
            console.log("Valores da Câmara 3: ", SALA_3_UMIDADE + ", " + SALA_3_TEMPERATURA);

            const segundos = Date.now() / 1000;

            const SALA_4_UMIDADE = (91.5 - 1.5 * Math.sin(2 * Math.PI * segundos / 2400) + (Math.random() - 0.5) * 0.6).toFixed(1);
            const SALA_4_TEMPERATURA = (9.8 + 0.7 * Math.sin(2 * Math.PI * segundos / 2400) + (Math.random() - 0.5) * 0.2).toFixed(1);
            await poolBancoDados.execute(
                'INSERT INTO leituraSensor (sensorUmidade, sensorTemperatura, fkSensorAmbiente, fkAmbienteProcesso, fkSensor) VALUES (?, ?, 4, 4, 1)',
                [SALA_4_UMIDADE, SALA_4_TEMPERATURA]
            );
            console.log("Valores da Câmara 4: ", SALA_4_UMIDADE + ", " + SALA_4_TEMPERATURA);
        }

    });

    // evento para lidar com erros na comunicação serial
    arduino.on('error', (mensagem) => {
        console.error(`Erro no arduino (Mensagem: ${mensagem}`)
    });
}

// função para criar e configurar o servidor web
const servidor = (
    valoresSensorUmidade,
    valoresSensorTemp,
    valoresSala2Umidade,
    valoresSala2Temperatura,
) => {
    const app = express();

    // configurações de requisição e resposta
    app.use((request, response, next) => {
        response.header('Access-Control-Allow-Origin', '*');
        response.header('Access-Control-Allow-Headers', 'Origin, Content-Type, Accept');
        next();
    });

    // inicia o servidor na porta especificada
    app.listen(SERVIDOR_PORTA, () => {
        console.log(`API executada com sucesso na porta ${SERVIDOR_PORTA}`);
    });

    // define os endpoints da API para cada tipo de sensor
    app.get('/sensores/umidade', (_, response) => {
        return response.json(valoresSensorUmidade);
    });
    app.get('/sensores/temperatura', (_, response) => {
        return response.json(valoresSensorTemp);
    });
    app.get('/sensores/umidade2', (_, response) => {
        return response.json(valoresSala2Umidade);
    });
    app.get('/sensores/temperatura2', (_, response) => {
        return response.json(valoresSala2Temperatura);
    });
}

// função principal assíncrona para iniciar a comunicação serial e o servidor web
(async () => {
    // arrays para armazenar os valores dos sensores
    const valoresSensorUmidade = [];
    const valoresSensorTemp = [];
    const valoresSala2Umidade = [];
    const valoresSala2Temperatura = [];


    // inicia a comunicação serial
    await serial(
        valoresSensorUmidade,
        valoresSensorTemp,
        valoresSala2Umidade,
        valoresSala2Temperatura,
    );

    // inicia o servidor web
    servidor(
        valoresSensorUmidade,
        valoresSensorTemp,
        valoresSala2Umidade,
        valoresSala2Temperatura,
    );
})();