import jwt from 'jsonwebtoken';
import { logger } from '../../Utils/Logger';

const SECRET_KEY = "my_secret_key";

export class JWTUtils {
// ???
    static generateToken(_id: string, role: string ): string {
        try {
            const payload = {_id, role};
            const token = jwt.sign(payload, SECRET_KEY, {expiresIn: "1year"});
            logger.info(`Token generated for user: ${payload._id}`);
            return token;
        } catch (error) {
            logger.error(`Token generation failed: ${error}`);
            throw new Error('Token generation failed');
        }
    }
    
    // אימות Token
    static verifyToken(token: string): any {
        try {
            const decoded = jwt.verify(token, SECRET_KEY);
            return decoded;
        } catch (error) {
            logger.warn(`Token verification failed: ${error}`);
            throw new Error('Invalid or expired token');
        }
    }
       
    }

