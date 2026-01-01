import winston from "winston";
import path from "path";


const logFilePath = path.join(__dirname, `../../logs/assignments.log`);

export const logger = winston.createLogger({
  level: 'debug',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'DD/MM/YYYY HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, method }) => {
      const httpMethod = method ? `[${method}] ` : '';
      return `[${timestamp}] ${httpMethod}${level.toUpperCase()}: ${message}`;
    })
  ),

  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename:logFilePath}),
  ],
});