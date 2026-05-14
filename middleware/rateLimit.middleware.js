import rateLimit from 'express-rate-limit';
import { ipKeyGenerator } from 'express-rate-limit';

const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // login attempts
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req, res) => {
    return ipKeyGenerator(req, res);
  }
});

export default rateLimiter;
