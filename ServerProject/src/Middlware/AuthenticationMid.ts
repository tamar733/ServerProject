import e, { Request, Response, NextFunction } from 'express';
import { logger } from "../Utils/Logger";
import { JWTUtils } from '../Routers/Authentication/JwtUtils';

export function authToken(req: Request, res: Response, next: NextFunction) {
   
      const authHeader = req.headers['authorization'];
      const token =  authHeader?.split(' ')[1];
      if (!token) {
        logger.warn('No token provided', { method: req.method });
        return res.status(401).json({ message: ' token is unvalid ' });
      }
      try {
          const decoded = JWTUtils.verifyToken(token);
          (req as any).user = {
              _id: decoded._id,
              role: decoded.role
          };
          logger.info(`User authenticated: ${decoded._id}`, { method: req.method });
          next();
          
      } catch (error) {
          logger.warn('Invalid or expired token! please login again.', { method: req.method });
          return res.status(401).json({ message: 'Invalid or expired token' });
      }
}