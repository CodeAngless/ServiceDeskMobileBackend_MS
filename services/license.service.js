import { poolPromise, sql } from '../config/dbConnections.js';
import cryptoService from './crypto.service.js';

const createLicense = async (data, user) => {
  const pool = await poolPromise;

  const payload =
    `${data.customerCode}@${data.startDate}@${data.endDate}` +
    `@${data.quantity}@${data.serialNo}`;

  const encryptedKey = cryptoService.encrypt(payload);

  await pool.request()
    .input('CustomerCode', sql.VarChar, data.customerCode)
    .input('CustomerName', sql.VarChar, data.customerName)
    .input('SerialNo', sql.VarChar, data.serialNo)
    .input('StartDate', sql.Date, data.startDate)
    .input('EndDate', sql.Date, data.endDate)
    .input('LicenceKey', sql.NVarChar, encryptedKey)
    .input('Quantity', sql.Int, data.quantity)
    .input('InsertBy', sql.VarChar, user.username)
    .input('Option', sql.VarChar, 'Add')
    .execute('ALM_spLicenceMaster');

  return encryptedKey;
};

const getAllLicenses = async () => {
  const pool = await poolPromise;
  const result = await pool.request()
    .query('SELECT  * from [AMS_ClientLicense]');

    console.log("dnjdjd",  result.recordset)
  // const decryptedData = cryptoService.decrypt(result.recordset.Lcng_Details);
  const decryptedData = Array.isArray(result.recordset)
  ? result.recordset.map(r => ({
      ...r,
      Lcng_Details: cryptoService.decrypt(r.Lcng_Details)
    }))
  : {
      ...result.recordset,
      Lcng_Details: cryptoService.decrypt(result.recordset.Lcng_Details)
    };
  console.log("decryptedData",  decryptedData)
  const parseLicenseString = (str) => {
  const parts = str.split("@");

  const [companyName, licenseId, ...rest] = parts;
  const licenses = [];
  const today = new Date();

  for (let i = 0; i + 2 < rest.length; i += 3) {
    const startDate = new Date(rest[i]);
    const endDate = new Date(rest[i + 1]);
    const amount = Number(rest[i + 2] || 0);

    const isExpired = endDate < today;
    const isActive = startDate <= today && endDate >= today;

    const daysRemaining = isExpired
      ? 0
      : Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));

    licenses.push({
      startDate: rest[i],
      endDate: rest[i + 1],
      amount,
      isActive,
      isExpired,
      daysRemaining
    });
  }

  return {
    companyName,
    licenseId,
    licenses
  };
};

  const finalResult = decryptedData.map(org => ({
  ...org,
  Lcng_Details: parseLicenseString(org.Lcng_Details)
}));
//    const str = decryptedData;
//   const parts = str.split("@");
//   console.log("parts", parts);

//   const [companyName, licenseId, ...rest] = parts;

//   const licenses = [];

//  for (let i = 0; i + 2 < rest.length; i += 3) {
//   licenses.push({
//     startDate: rest[i],
//     endDate: rest[i + 1],
//     amount: Number(rest[i + 2] || 0)
//   });
// }
//   const results = {
//     companyName,
//     licenseId,
//     licenses,
//   };

  console.log(finalResult);

  return finalResult;
};

export default {
  createLicense,
  getAllLicenses
};

const getDetailsByLicenseKey = async () => {
  const pool = await poolPromise;
  const result = await pool.request()
    .query('SELECT  * from [AMS_ClientLicense]');
}
