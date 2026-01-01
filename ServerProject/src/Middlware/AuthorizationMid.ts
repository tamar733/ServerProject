import { Request, Response, NextFunction } from 'express';
import { logger } from "../Utils/Logger";

export function authRole(allowedRole: string) {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = (req as any).user;

        if (user.role !== allowedRole) {
            logger.warn(`Access denied. Required: ${allowedRole}, Got: ${user.role}`, { method: req.method });
            return res.status(403).json({ message: 'Forbidden - No access permission' });
        }
        
        logger.info("success! ", { method: req.method });
        next();
    };
}