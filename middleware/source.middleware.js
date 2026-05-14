const allowedSources = {
  web: true,
  android: true,
  ios: false,
  postman: true
};

const sourceMiddleware = (req, res, next) => {
  const source = req.headers['x-client-source'];
  if (!allowedSources[source]) {
    return res.status(403).json({ message: 'Source disabled' });
  }
  req.clientSource = source;
  next();
};

export default sourceMiddleware;
