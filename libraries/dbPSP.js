const mariadb = require('mysql2');
const dotenv = require('dotenv');
dotenv.config();

// ==> Conexão com a Base de Dados:
const poolPSP = mariadb.createPool({
  user: process.env.PGUSER_PSP,
  host: process.env.PGHOST_PSP,
  database: process.env.PGDATABASE_PSP,
  password: process.env.PGPASSWORD_PSP,
  port: process.env.PGPORT_PSP,
});

// Lidar com o evento de conexão inicial
poolPSP.on('connect', () => {
  console.log('Base de Dados PSP conectado com sucesso!');
});

// Lidar com o evento de fechamento do pool
poolPSP.on('release', () => {
  console.log('Pool de conexões PSP fechado');
});

// Função para executar consultas
function queryPSP(text, params) {
  return new Promise((resolve, reject) => {
    poolPSP.query(text, params, (err, result) => {
      if (err) {
        return reject(err);
      }
      resolve(result);
    });
  });
}

module.exports = { queryPSP };