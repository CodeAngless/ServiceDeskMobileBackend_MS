// import sql from "mssql/msnodesqlv8.js";

// import { config } from "dotenv";

// const connection = () => {
//   config();
//   const { DB_HOST, DB_NAME, DB_USER, DB_PASSWORD } = process.env;

//   console.log("DBHOST", DB_HOST);
//   return sql.connect({
//     server: DB_HOST,
//     user: DB_USER,
//     password: DB_PASSWORD,
//     database: DB_NAME,
//     driver: "msnodesqlv8",
//     option: {
//       trustedConnection: true,
//     },
//   });


// };

// // export default connection();

// const { DB_HOST, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
// const poolPromise = new sql.ConnectionPool({
//   server: DB_HOST,
//   user: DB_USER,
//   password: DB_PASSWORD,
//   database: DB_NAME,
//   driver: "msnodesqlv8",
//   option: {
//     trustedConnection: true,
//   },
// })
//   .connect()
// .then(pool => {
//   console.log('Connected to MSSQL')
//   return pool
// })
// .catch(err => console.log('Database Connection Failed! Bad Config: ', err))

// export {poolPromise, sql, connection}
import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const {
  DB_HOST,
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DB_PORT
} = process.env;

let pool; // ✅ shared reference

const poolPromise = new sql.ConnectionPool({
  server: DB_HOST,
  port: Number(DB_PORT || 1433),
  database: DB_NAME,
  user: DB_USER,
  password: DB_PASSWORD,
  options: {
    encrypt: false,              // true if Azure
    trustServerCertificate: true // local/dev
  }
})
  .connect()
  .then(p => {
    pool = p; // ✅ store pool reference
    return pool;
  })
  .catch(err => {
    console.error('❌ Database Connection Failed', err);
    throw err;
  });

export { sql, poolPromise };

// ✅ Proper pool cleanup for Jest / tests
export const closePool = async () => {
  if (pool && pool.connected) {
    await pool.close();
    pool = null;
  }
};
