import { Request, Response, NextFunction } from 'express';
import { logger } from "../Utils/Logger";
import { User } from '../DB_Service/Users/UserModel';

export function passwordStrength(req: Request, res: Response, next: NextFunction) {
    const password: string = req.body.password;
    if(password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)){
        logger.warn(`Weak password! `, { method: req.method });
        return res.status(400).json({
            message: "Password must be at least 8 characters long and include letters and numbers."
        });
    }
    next();
};

export async function userUniqueness(req: Request, res: Response, next: NextFunction) {

        const { userId, email } = req.body;
        const userExists = await User.findOne({ $or: [{ _id: userId }, { email }] });
        if (userExists) {
            logger.warn(`User already exists! `, { method: req.method });
            return res.status(400).json({
                message: "UserId or email already exists."
            });
        }
        next();
}
//  הוספנו את הבדיקה הזו בMIDDLEWARE  מכיוון שזה עוד לפני הכניסה לפונקצית הרישום ולולידציות נוספות, כדי לשלוח שגיאה מתאימה
export function validateRequiredFields(req: Request, res: Response, next: NextFunction) {
    const { userId, name, email, password, role } = req.body;
    
    const missingFields = [];
    
    if (!userId) missingFields.push('userId');
    if (!name) missingFields.push('name');
    if (!email) missingFields.push('email');
    if (!password) missingFields.push('password');
    if (!role) missingFields.push('role');
    
    if (missingFields.length > 0) {
        logger.warn(`Missing required fields: ${missingFields.join(', ')}`);
        return res.status(400).json({ 
            message: `Missing required fields: ${missingFields.join(', ')}`,
            missingFields: missingFields
        });
    }
    next();
}