import licenseService from '../services/license.service.js';

export const create = async (req, res) => {
  const result = await licenseService.createLicense(req.body, req.user);
  res.json(result);
};

export const getAll = async (req, res) => {
  const data = await licenseService.getAllLicenses();
  res.json(data);
};
