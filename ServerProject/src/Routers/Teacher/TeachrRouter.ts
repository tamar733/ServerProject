import express, { Request, Response } from "express";
import { logger } from "../../Utils/Logger";
import { authToken } from "../../Middlware/AuthenticationMid";
import { authRole } from "../../Middlware/AuthorizationMid";
import { AssignmentsService } from "../../DB_Service/Assignments/AssignmentsService";

const assignmentsService = new AssignmentsService();
const router = express.Router();
router.use(authToken , authRole('Teacher'));

router.post('/assignments', async (req: Request, res: Response) => {
    try {
        const { title, description, dueDate } = req.body;
        const assignment = await assignmentsService.createAssignment(title, description, dueDate);
        
        res.status(201).json(assignment);
    } catch (error: any) {
        logger.error(`Assignment creation failed: ${error.message}`);
        res.status(400).json({ error: error.message });
    }
});

router.get('/submissions', async (req: Request, res: Response) => {
    try {
        const submissions = await assignmentsService.getAllSubmissions();
        logger.info('Viewing submissions');
        res.status(200).json(submissions);
    } catch (error: any) {
        logger.error(`Failed to fetch submissions: ${error.message}`);
        res.status(400).json({ error: error.message });
    }
});

router.put('/submissions/:studentId/:assignmentId', async (req: Request, res: Response) => {
    try {
        const { studentId, assignmentId } = req.params;
        const { grade, feedback } = req.body;
        const submission = await assignmentsService.updateSubmission(studentId, assignmentId, grade, feedback);
        
        res.status(200).json(submission);

    } catch (error: any) {
        logger.error(`Submission update failed: ${error.message}`);
        res.status(400).json({ error: error.message });
    }
});

router.get('/stats/averages', async (req: Request, res: Response) => {
    try {
        const averages = await assignmentsService.getAverageGrades();
        logger.info('Viewing averages');
        res.status(200).json(averages);

    } catch (error: any) {
        logger.error(`Failed to calculate averages: ${error.message}`);
        res.status(400).json({ error: error.message });
    }
});

export default router;