const con = require('../ti_enviaremail/libraries/db');
const conTI = require('../ti_enviaremail/libraries/dbTI');
const conPSP = require('../ti_enviaremail/libraries/dbPSP');
const helper = require('../tiwhatsapp/helper');
const nodemailer = require('nodemailer');
const { subDays, format } = require('date-fns');
//const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs');
const Papa = require('papaparse');
const cron = require('node-cron');
const { exec } = require('child_process');

// Configurar o transporte
let transporter = nodemailer.createTransport({
    host: "mail.itscs.com.br",
    port: 465,
    secure: true,
    auth: {
        user: 'alvaro.lima@itscs.com.br',
        pass: 'Itscs@135'
    }
});

//cagece
async function enviarEmail() {
    try {

        const hoje = new Date;
        const dia = hoje.getDate();
        const mes = (hoje.getMonth() + 1);
        const ano = hoje.getFullYear();

        const hora = hoje.getHours();
        const minutos = hoje.getMinutes();
        const segundos = hoje.getSeconds();
        const horaHoje = helper.monta_data_hora(hora) + ":" + helper.monta_data_hora(minutos) + ":" + helper.monta_data_hora(segundos);

        var flg=0;
        var xmes=mes<10 ? '0'+mes : mes;
        var xdia=dia<10 ? '0'+dia : dia;

        var anomes = ano + "-" + xmes;
        var anomesdia = ano + "-" + xmes + "-" + xdia;
        var naoprocessado = 0;

        const datahoraf = xdia + "/" + xmes + "/" + ano + " " + horaHoje;

        console.log("Executando o enviarEmail:",datahoraf);

        //verifica somente para abrir o banco TI
        var query = 'SELECT current_date;';
        var retorno = await conTI.queryTI(query);

        //CAGECE
        //verifica a qtde de ligações nao processadas do mes atual que não foram enviadas para a cagece 
        var query = "SELECT count(*) as naoprocessado from public.ligacoes " + 
                    "where (processado = 1 or processado = 0) and protocolo > '0' " +
                    "and to_char(data, 'yyyy-mm') = '"+anomes+"';"; 
        var retorno = await con.queryCagece(query);
        var resposta = retorno['rows'];
        var size = Object.keys(resposta).length;
                        
        for (let i=0;i<size;i++){

            if(resposta[i]){
                naoprocessado = resposta[i].naoprocessado;
            }
        }        

        if (naoprocessado>5000){
            var email_destino = "alvaromlima@gmail.com";
            //busca se o email ja foi enviado
            var query = "SELECT * FROM public.emails " +
                        "WHERE email = '" + email_destino + "' " + 
                        "AND to_char(datahora, 'YYYY-MM-DD') = '" + anomesdia + "';";
            var retorno = await conTI.queryTI(query);
            var resposta = retorno['rows'];
            // Se não existe na tabela , grava e marca para enviar email com flg=1
            if (resposta == '') {
                flg = 1;
            }else{
                // Se existe na tabela busca a datahora que foi gravado e calcula a diferença
                // da datahora atual com a datahora da tabela
                var size = Object.keys(resposta).length;
                
                for (let i=0;i<size;i++){

                    if(resposta[i]){

                        var datahora  = resposta[i].datahora;
                    }
                }        

                var HorasF = new Date;
                HorasF.setHours(HorasF.getHours() - 3);
                var HorasE = new Date(datahora);
                HorasE.setHours(HorasE.getHours() - 3);

                let diferencaEmMilissegundos = HorasF - HorasE;
                let diferencaEmMinutos = Math.floor(diferencaEmMilissegundos / 60000);
                // Verifica se passaram 30 minutos, envia email novamente
                if (diferencaEmMinutos > 30) {
                    flg = 2;
                }    
            }        
                    
            if (flg==1 || flg==2){
                var corpo = "ATENÇÃO!!!\n\nExistem " + naoprocessado + " ligações que não foram processadas!!!\n1 - Favor verificar nos logs;\n2 - No banco da cagece;\n3 - Reiniciar o serviço CAGEGE_PROCESSA pelo AAPANEL;";    
                var demais_email_destino = "; alvaro.lima@itscs.com.br; jean.passos@itscs.com.br";
                //usar quando for para produção
                //demais_email_destino+='; equipeti@itscs.com.br'; 

                // envia o email se ainda não foi enviado ou passou 30 minutos do envio do email anterior
                // send mail with defined transport object
                const info = await transporter.sendMail({
                    from: 'alvaro.lima@itscs.com.br',
                    to: email_destino + demais_email_destino,
                    subject: 'Atenção!!! Ligações não Enviadas para a CAGECE',
                    text: corpo
                });
            
                console.log("Message sent: %s", info.messageId);
                // Message sent: <d786aa62-4e0a-070a-47ed-0b0666549519@ethereal.email>
                //grava o registro na tabela emails
                if (flg==1){
                    var query1 =
                        "INSERT INTO public.emails (email, corpo, datahora) " + 
                        "VALUES('"+email_destino+"', '"+corpo+"', CURRENT_TIMESTAMP);";
                    //console.log(query1);    
                    await conTI.queryTI(query1);
                }    
                // atualiza a tabela se passou 30 minutos
                if (flg==2){
                    var query1 =
                        "UPDATE public.emails SET datahora = CURRENT_TIMESTAMP " +
                        "where email='"+email_destino+
                        "' AND to_char(datahora, 'YYYY-MM-DD') = '" + anomesdia + "';";
                    //console.log(query1);    
                    await conTI.queryTI(query1);
                }    
            }
        }
    } catch (error) {
        console.error('Erro ao enviar e-mail ', error);
    }

}

// Função para enviar e-mails a cada 30 minutos
async function enviarEmailAIntervalos() {
    await enviarEmail();
    setTimeout(enviarEmailAIntervalos, 10 * 60 * 1000); // 10 minutos * 60 segundos * 1000 milissegundos
}

// Inicia o processo de envio de e-mails - CAGECE
enviarEmailAIntervalos();
console.log('Envio de e-mails agendado a cada 30 minutos.');

// Função para executar o script.js
function executarScript() {
    console.log("Executando script.js...");
    exec("node script.js", (error, stdout, stderr) => {
        if (error) {
            console.error(`Erro ao executar script.js: ${error.message}`);
            return;
        }
        if (stderr) {
            console.error(`Erro de execução: ${stderr}`);
            return;
        }
        console.log(`Saída do script.js: ${stdout}`);

        // Captura apenas o número após "Saída do comando:"
        const match = stdout.match(/Saída do comando:\s*(\d+)/);
        if (match) {
            const resultado = parseInt(match[1], 10);
            console.log(`Número extraído: ${resultado}`);
            if (resultado>100){
                email_dialer(`${resultado}`);
            }
        } else {
            console.error("Não foi possível capturar a saída do comando.");
        }        
    });
}

async function email_dialer(ndialer){
    console.log(ndialer);
    //processarSaida(resultado);
    var corpo = "ATENÇÃO!!!\n\nExistem " + ndialer + " DIALERS ATIVOS no ip '10.70.10.252' da cagece!!!" + 
                "\n Para resolver deve-se:" + 
                "\n- Acessar o sistema WEB da Cagece pelo link:" + 
                "\n- http://its.cagece.local/index.html" + 
                "\n- Informar Login e Senha" +
                "\n- Em TI, Dialer, deve clicar em Stop e em seguida clicar 'Executar Kill'" +
                "\n- e quando terminar a Barra de Progresso , clicar em Start.";    
    var email_destino = "alvaro.lima@itscs.com.br; jean.passos@itscs.com.br";
    //var email_destino = "alvaromlima@gmail.com"; // teste
    //usar quando for para produção
    var demais_email_destino = '; equipeti@itscs.com.br'; 

    // envia o email se ainda não foi enviado ou passou 30 minutos do envio do email anterior
    // send mail with defined transport object
    const info = await transporter.sendMail({
        from: 'alvaro.lima@itscs.com.br',
        to: email_destino+demais_email_destino,
        subject: 'Atenção!!! DIALERS ATIVOS da CAGECE',
        text: corpo
    });

    console.log("Message sent: %s", info.messageId);
}

// Agendando script.js para rodar a cada 2 horas
cron.schedule('0 */2 * * *', () => {
    executarScript();
});
//CAGECE

//PSP - SMS
async function gerarCSV(dados) {
    const today = new Date();

    const xdia = RetornaUltimoDiadoMes();
    var mes = today.getMonth();
    var ano = today.getFullYear();
    if (mes==0){
        mes = 12;
        ano--;
    }
    var xmes=mes<10 ? '0'+mes : mes;
    var arquivo = "extrato_sms_01"+xmes+"_"+xdia+xmes+ano+".csv";

    const rows = dados.rows;
    const dadosExtraidos = rows.map(row => ({
        data_envio: row.data_envio,
        enviados: row.enviados,
        recebidos: row.recebidos,
        nao_enviados: row.nao_enviados,
        nao_recebidos: row.nao_recebidos
    }));
    
    const csv = Papa.unparse(dadosExtraidos, {
        delimiter: ';'
    });

    fs.writeFileSync(arquivo, csv);
    console.log(arquivo+' Arquivo CSV gerado com sucesso.');
}

async function extratosms() {

    //cria tabela que vai gravar os retorno1, retorno2, retorno3 
    var query = "DROP TABLE IF EXISTS public.extrato_sms;";
    await conTI.queryTI(query);
    
    query = "CREATE TABLE public.extrato_sms (" +
	        "data_envio varchar(10) NULL,"      +
	        "enviados int8 NULL DEFAULT 0,"     +
	        "recebidos int8 NULL DEFAULT 0,"    +
	        "nao_enviados int8 NULL DEFAULT 0," +
	        "nao_recebidos int8 NULL DEFAULT 0);";
    await conTI.queryTI(query);

    const today = new Date();
    const dia = today.getDate();

    const yesterday = subDays(today, dia);

    // Formata as datas para o formato 'YYYY-MM-DD'
    const startDate = format(new Date(today.getFullYear(), today.getMonth()-1, 1), 'yyyy-MM-dd'); // Primeiro dia do mês atual
    const endDate = format(yesterday, 'yyyy-MM-dd'); // Ontem

    //Pesquisa do 81(psp) , os sms enviados e recebidos do primeiro dia ao ultimo dia do mês anterior 
    var query = "SELECT DATE_FORMAT(DT_SMSEnviado, '%d/%m/%Y') AS data_envio, " + 
                "count(IC_SMSEnviado) AS enviados,"   +
                "count(IC_SMSRecebido) AS recebidos " +
                "FROM Integracao " + 
                "WHERE DATE_FORMAT(DT_SMSEnviado, '%Y-%m-%d') BETWEEN '"+startDate+"' AND '"+endDate+"' " +
                "AND ID_TipoSMS IN (1,2,4) GROUP BY DATE_FORMAT(DT_SMSEnviado, '%Y-%m-%d')";
    var retorno1 = await conPSP.queryPSP(query);
    retorno1.forEach(linha1 => {
        query = "INSERT INTO public.extrato_sms (data_envio, enviados, recebidos, nao_enviados, nao_recebidos) " +
                "VALUES('"+linha1.data_envio+"', "+linha1.enviados+", "+linha1.recebidos+", 0, 0)";
        SMS(query);
    });

    //Pesquisa do 81(psp) , os sms não enviados do primeiro dia ao ultimo dia do mês anterior 
    var query = "SELECT DATE_FORMAT(DT_IntegracaoLeitura, '%d/%m/%Y') AS data_envio, " + 
                "count(DT_IntegracaoLeitura) as nao_enviado FROM Integracao " +
                "WHERE DATE_FORMAT(DT_IntegracaoLeitura, '%Y-%m-%d') BETWEEN '"+startDate+"' AND '"+endDate+"' " +
                "AND IC_SMSEnviado IS null GROUP BY DATE_FORMAT(DT_IntegracaoLeitura, '%Y-%m-%d')";
    var retorno2 = await conPSP.queryPSP(query);
    retorno2.forEach(linha2 => {
        query = "UPDATE public.extrato_sms SET nao_enviados="+linha2.nao_enviado+" WHERE data_envio='"+linha2.data_envio+"'";
        SMS(query);
    });

    //Pesquisa do 81(psp) , os sms não recebido do primeiro dia ao ultimo dia do mês anterior 
    var query = "SELECT  DATE_FORMAT(DT_SMSEnviado, '%d/%m/%Y') AS data_envio, " + 
                "count(DT_IntegracaoLeitura) AS nao_recebido FROM Integracao " +
                "WHERE DATE_FORMAT(DT_SMSEnviado, '%Y-%m-%d') BETWEEN '"+startDate+"' AND '"+endDate+"' " +
                "AND IC_SMSRecebido IS NULL AND ID_TipoSMS IN (1,2,4) GROUP BY DATE_FORMAT(DT_SMSEnviado, '%Y-%m-%d')";
    var retorno3 = await conPSP.queryPSP(query);
    retorno3.forEach(linha3 => {
        query = "UPDATE public.extrato_sms SET nao_recebidos="+linha3.nao_recebido+" WHERE data_envio='"+linha3.data_envio+"'";
        SMS(query);
    });

    await sleep(2000);

    query = "select * from public.extrato_sms order by data_envio";
    const dados = await conTI.queryTI(query);
    //gera csv da resposta do select
    await gerarCSV(dados);

    //envio email com anexo
    const xdia = RetornaUltimoDiadoMes();
    var mes = today.getMonth();
    var ano = today.getFullYear();
    if (mes==0){
        mes = 12;
        ano--;
    }
    var xmes=mes<10 ? '0'+mes : mes;
    var arquivo = "extrato_sms_01"+xmes+"_"+xdia+xmes+ano+".csv";
    console.log("Arquivo no email:"+arquivo);

    var corpo = "Srs.\n\nEm anexo esta o csv que contem o extrato de sms do mês " + xmes + "/" + ano;    
    var email_destino = "alvaro.lima@itscs.com.br; jean.passos@itscs.com.br";
    //var email_destino = "alvaromlima@gmail.com";

    //send mail with defined transport object
    const info = await transporter.sendMail({
        from: 'alvaro.lima@itscs.com.br',
        to: email_destino,
        subject: 'Extrato SMS',
        text: corpo,
        attachments: [
            {
              filename: arquivo,
              path: arquivo,
            },
        ],        
    });

    console.log("Message sent: %s", info.messageId);
    // Message sent: <d786aa62-4e0a-070a-47ed-0b0666549519@ethereal.email>

}

function isBissexto(ano) {
    return (ano % 4 === 0 && ano % 100 !== 0) || (ano % 400 === 0);
}

function RetornaUltimoDiadoMes(){
    const today = new Date();
    var mes = today.getMonth();
    var ano = today.getFullYear();
    if (mes==0){
        mes = 12;
        ano--;
    }
    var xmes=mes<10 ? '0'+mes : mes;
    console.log(xmes+" "+ano);
    if (xmes == '01' || xmes == '03' || xmes == '05' || xmes == '07' || xmes == '08' || xmes == '10' || xmes == '12'){
        return 31;
    }else if (xmes == '04' || xmes == '06' || xmes == '09' || xmes == '11') {
        return 30;
    }else{
        if (isBissexto(ano)) {
            return 29;
        } else {
            return 28;
        }        
    }
}

async function SMS(query){
    console.log(query);
    await conTI.queryTI(query);
}

function sleep(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds))
}

//Extrato sms - Prefeitura Santana Parnaiba
//Chamada para enviar todo dia 1 as 8horas e 10 minutos
cron.schedule('10 8 1 * *', () => {
    extratosms();
});

//extratosms();
//PSP - SMS
