import express, { Request, Response as Resp } from "express";
import { userUniqueness, passwordStrength , validateRequiredFields } from "../../Middlware/UserValidationMid";
import { UserService } from "../../DB_Service/Users/UserService";
import { logger } from "../../Utils/Logger";

const userService = new UserService();
export const router = express.Router();

router.post('/register', validateRequiredFields, userUniqueness, passwordStrength, async (req: Request, res: Resp) => {
    try {
        const newUser = await userService.register(req.body);
        res.status(201).json(newUser);
    } catch (error: any) {
        logger.error(`Error in registration: ${error.message}`);
        res.status(400).json({ message: error.message });
    }
});

router.post('/login', async (req: Request, res: Resp) => {
    try {
        const token = await userService.login(req.body);
        res.status(200).json(token);
    }
     catch (error: any) {
        logger.error(`Error in login: ${error.message}`);
        res.status(400).json({ message: error.message });
    }
});

