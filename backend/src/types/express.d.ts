// # Mở rộng kiểu Request của Express để có req.user

import 'multer';

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}