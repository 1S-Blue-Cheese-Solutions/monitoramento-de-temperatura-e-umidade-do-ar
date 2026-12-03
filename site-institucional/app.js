var caminho_env = process.env.NODE_ENV === 'dev' ? '.env.dev' : '.env';
// Acima, temos o uso do operador ternário para definir o caminho do arquivo .env
// A sintaxe do operador ternário é: condição ? valor_se_verdadeiro : valor_se_falso

require("dotenv").config({ path: caminho_env });

if (!process.env.SESSION_SECRET) {
    require("dotenv").config({ path: ".env.session", override: true });
}

if (!process.env.SESSION_SECRET) {
    throw new Error("Configure SESSION_SECRET no ambiente da aplicação ou em .env.session.");
}

var express = require("express");
var session = require("express-session");
var cors = require("cors");
var path = require("path");
var PORTA_APP = process.env.APP_PORT;
var HOST_APP = process.env.APP_HOST;

var app = express();

var indexRouter = require("./src/routes/index");
var usuarioRouter = require("./src/routes/usuarios");
var especificaRouter = require("./src/routes/especifica");
var locaisRouter = require("./src/routes/locais");
var usuarioInterno = require("./src/routes/usuarioInterno");
var dashboardGeralRouter = require("./src/routes/dashboardGeral");
var exigirSessao = require("./src/middlewares/escopoUsuario").exigirSessao;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

app.use(cors());

app.use(session({
    name: "sessao",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: "auto" }
}));

app.use("/", indexRouter);
app.use("/usuarios", usuarioRouter);
app.use("/especifica", exigirSessao, especificaRouter);
app.use("/locais", exigirSessao, locaisRouter);
app.use("/usuarioInterno", exigirSessao, usuarioInterno);
app.use("/dashboardGeral", exigirSessao, dashboardGeralRouter);

app.listen(PORTA_APP, function () {
    console.log(`
    ##   ##  ######   #####             ####       ##     ######     ##              ##  ##    ####    ######  
    ##   ##  ##       ##  ##            ## ##     ####      ##      ####             ##  ##     ##         ##  
    ##   ##  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##        ##   
    ## # ##  ####     #####    ######   ##  ##   ######     ##     ######   ######   ##  ##     ##       ##    
    #######  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##      ##     
    ### ###  ##       ##  ##            ## ##    ##  ##     ##     ##  ##             ####      ##     ##      
    ##   ##  ######   #####             ####     ##  ##     ##     ##  ##              ##      ####    ######  
    \n\n\n                                                                                                 
    Servidor do seu site já está rodando! Acesse o caminho a seguir para visualizar .: http://${HOST_APP}:${PORTA_APP} :. \n\n
    Você está rodando sua aplicação em ambiente de .:${process.env.AMBIENTE_PROCESSO}:. \n\n
    \tSe .:desenvolvimento:. você está se conectando ao banco local. \n
    \tSe .:producao:. você está se conectando ao banco remoto. \n\n
    \t\tPara alterar o ambiente, comente ou descomente as linhas 1 ou 2 no arquivo 'app.js'\n\n`);
});
