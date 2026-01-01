import { Request, Response, NextFunction } from 'express';
import { logger } from '../Utils/Logger';

export const loggerMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const { method, originalUrl } = req;
  const timestamp = new Date().toLocaleString('he-IL');
  logger.info(`${timestamp} - ${method} ${originalUrl}`);
  next();
};
