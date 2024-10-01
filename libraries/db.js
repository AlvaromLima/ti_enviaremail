const { Pool } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

// ==> Conexão com a Base de Dados:
const pool = new Pool({
  user: process.env.PGUSER,
  host: process.env.PGHOST,
  database: process.env.PGDATABASE,
  password: process.env.PGPASSWORD,
  port: process.env.PGPORT,
});

// Lidar com o evento de conexão inicial
pool.on('connect', () => {
  console.log('Base de Dados Cagece conectado com sucesso!');
});

// Lidar com o evento de fechamento do pool
pool.on('release', () => {
  console.log('Pool de conexões Cagece fechado');
});

// Função para executar consultas
function queryCagece(text, params) {
  return new Promise((resolve, reject) => {
    pool.query(text, params, (err, result) => {
      if (err) {
        return reject(err);
      }
      resolve(result);
    });
  });
}

module.exports = { queryCagece };