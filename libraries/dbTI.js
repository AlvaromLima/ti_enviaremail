const { Pool } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

// ==> Conexão com a Base de Dados:
const poolTI = new Pool({
  user: process.env.PGUSER_TI,
  host: process.env.PGHOST_TI,
  database: process.env.PGDATABASE_TI,
  password: process.env.PGPASSWORD_TI,
  port: process.env.PGPORT_TI,
});

// Lidar com o evento de conexão inicial
poolTI.on('connect', () => {
  console.log('Base de Dados TI conectado com sucesso!');
});

// Lidar com o evento de fechamento do pool
poolTI.on('release', () => {
  console.log('Pool de conexões TI fechado');
});

// Função para executar consultas
function queryTI(text, params) {
  return new Promise((resolve, reject) => {
    poolTI.query(text, params, (err, result) => {
      if (err) {
        return reject(err);
      }
      resolve(result);
    });
  });
}

module.exports = { queryTI };