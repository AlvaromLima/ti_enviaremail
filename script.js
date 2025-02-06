const { Client } = require("ssh2");

const conn = new Client();
const SERVER_IP = "10.70.10.252";
const USER = "root";
const PASSWORD = "1ts@Cust0m3R";

conn.on("ready", () => {
    console.log("Conectado ao servidor!");
    conn.exec("ps aux | grep dialer | wc -l", (err, stream) => {
        if (err) throw err;
        stream
            .on("data", (data) => {
                console.log(`Saída do comando: ${data.toString()}`);
            })
            .stderr.on("data", (data) => {
                console.error(`Erro: ${data.toString()}`);
            })
            .on("close", () => {
                conn.end();
            });
    });
}).connect({
    host: SERVER_IP,
    port: 22,
    username: USER,
    password: PASSWORD
});

