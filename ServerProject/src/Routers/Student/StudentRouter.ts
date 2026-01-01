import express, { Request, Response as Resp } from "express";
import { logger } from "../../Utils/Logger";
import { authToken } from "../../Middlware/AuthenticationMid";
import { SubmissionService } from "../../DB_Service/Submission/SubmissionService";

export const StudentRouter = express.Router();
const submissionService = new SubmissionService();
console.log('StudentRouter initialized');
StudentRouter.use(authToken);

StudentRouter.get('/assignments', async (req: Request, res: Resp) => {
    try {
        const openAssignments = await submissionService.getOpenAssignments();
        if(openAssignments.length === 0){
            res.status(200).json({ message: 'No open assignments available' });
        }
        res.status(200).json(openAssignments);  
    }
    catch (error: any) {
        logger.error(`Error fetching assignments: ${error.message}`);
        res.status(500).json({ error: 'Failed to fetch assignments' });
    }
});

StudentRouter.post('/submissions', async (req: Request, res: Resp) => {
    try {
        const { assignmentId, githubLink, partnerId } = req.body;
       const studentId = (req as any).user._id;
        const submission = await submissionService.createSubmission(assignmentId, studentId, githubLink , partnerId);
        res.status(201).json(submission);
    }
    catch (error: any) {
        logger.error(`Error creating submission: ${error.message}`);
        res.status(400).json({ error: `Failed to create submission: ${error.message}` });
    }
});

StudentRouter.get('/submissions/me', async (req: Request, res: Resp) => {
    try {
        const studentId = (req as any).user._id;
        console.log(`Fetching submissions for student: ${studentId}`);
        const submissions = await submissionService.getSubmissionsByStudent(studentId);
        res.status(200).json(submissions);
    }
    catch (error: any) {
        logger.error(`Error fetching submissions: ${error.message}`);
        res.status(500).json({ error: 'Failed to fetch submissions' });
    }
});