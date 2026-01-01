import { Submission, ISubmission } from './SubmissionModel';
import { logger } from '../../Utils/Logger';
import { Assignment} from '../Assignments/assignmentModel';
import { User } from '../Users/UserModel';
import { AssignmentsService } from '../Assignments/AssignmentsService';

const assignmentsService = new AssignmentsService();

export class SubmissionService{
// צפייה בתרגילים פתוחים
    async getOpenAssignments() {
        try {
            const assignments = await Assignment.find().exec();
            
            if (!assignments || assignments.length === 0) {
                logger.info('No assignments found');
                return [];
            }
            
            const openAssignments = assignments.filter((assignment: any) => assignment.isOpen);
            
            if (openAssignments.length === 0) {
                logger.info('No open assignments found');
                return [];
            }
            
            logger.info(`Fetched ${openAssignments.length} open assignments`);
            return openAssignments;
        } catch (error: any) {
            logger.error(`Failed to fetch open assignments: ${error.message}`);
            throw new Error('Failed to fetch open assignments');
        }
    }
// הגשת תרגיל
    async createSubmission(assignmentId: string, studentId: string, githubLink: string, partnerId?: string) {
        try {
            if (partnerId) {
                const partner = await User.findById(partnerId);
                if (!partner || partner.role !== 'Student' || partner._id.toString() === studentId) {
                    logger.warn(`Invalid partner ID: ${partnerId}`);
                    throw new Error('Partner not found, the partner must be a registered student');
                }
            }
            const isExistingSubmission = await Submission.findOne({
                $or: [
                    { assignmentId, studentId },
                    { assignmentId, partnerId }
                ]
            });
            
            if (isExistingSubmission) {
                logger.warn(`Submission already exists: ${isExistingSubmission._id}`);
                throw new Error('Submission already exists');
            }

            const newSubmission = new Submission({
                assignmentId,
                studentId,
                githubLink,
                partnerId,
                isGraded: false
            });
             await newSubmission.save();
            logger.info(`Submission created: ${newSubmission._id}`);
            return newSubmission;
        } 
        catch (error: any) {
            logger.error(`Error creating submission: ${error.message}`);
            throw new Error(` ${error.message}`);
        }
    }

    // צפייה בהגשות של סטודנט
async getSubmissionsByStudent(studentId: string) {
    try {
        const submissions = await Submission.find({
            $or: [
                { studentId: studentId },  
                { partnerId: studentId }       
            ]
        })
        .populate('assignmentId', 'title')  
        .exec();
        
        if (!submissions || submissions.length === 0) {
            logger.info(`No submissions found for student: ${studentId}`);
            return {
                submissions: [],
                classAverage: 0
            };
        }
        const allSubmissionAVG = await assignmentsService.getAverageGrades();
        let classAverage = 0;
        const AVGclassAndAssignment:any = {};
        // לולאה על ההגשות של הסטודנט
        for (const submission of submissions) {
            const assignmentTitle = (submission as any).assignmentId.title;
            
            if (!AVGclassAndAssignment[assignmentTitle]) {
                AVGclassAndAssignment[assignmentTitle] = {
                    assignmentTitle,
                    mySubmissions: [],
                    classAverage: 0
                };
            }
            AVGclassAndAssignment[assignmentTitle].mySubmissions.push(submission);
            AVGclassAndAssignment[assignmentTitle].assignmentTitle = assignmentTitle;
            // חיפוש ממוצע כיתתי לפי שם המשימה
            for (const avgData of allSubmissionAVG) {
                if (avgData.assignmentTitle === assignmentTitle) {
                    // נמצא התאמה - זה הממוצע הכיתתי למשימה הזו
                    AVGclassAndAssignment[assignmentTitle].classAverage = avgData.average;
                    break; 
                }
            }
        }       
        logger.info(`Fetched ${submissions.length} submissions for student: ${studentId}`);
        return AVGclassAndAssignment;
      
    } 
    catch (error: any) {
        logger.error(`Failed to fetch submissions: ${error.message}`);
        throw new Error('Failed to fetch submissions');
    }
}

}