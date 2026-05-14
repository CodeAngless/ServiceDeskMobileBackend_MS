import logService from '../services/log.service.js';

export const getLogs = async (req, res) => {
  const logs = await logService.getLogs();
  res.json(logs);
};
