import express from 'express';
import { loggerMiddleware } from './Middlware/LoggerMid';
import { router as authRouter } from './Routers/Authentication/AuthenticationRouter';
import teacherRouter from './Routers/Teacher/TeachrRouter';
import { StudentRouter } from './Routers/Student/StudentRouter';
import { errorHandler } from './Middlware/ErrorHandlerMid';
import {myDB} from './db';

const app = express();

// CORS middleware
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
    } else {
        next();
    }
});

app.use(express.json());
app.use(loggerMiddleware);

myDB.getDB();

app.use('/auth', authRouter);
app.use('/teacher', teacherRouter);
app.use('/student', StudentRouter);

app.use(errorHandler);

export default app;