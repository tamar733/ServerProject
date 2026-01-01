import { Assignment, IAssignment } from './assignmentModel';
import { Submission } from '../Submission/SubmissionModel';
import { logger } from '../../Utils/Logger';

export class AssignmentsService {
    // create new assignment
    async createAssignment(title: string, description: string, dueDate: Date) {
        if (!title || title.trim() === '') {
            logger.warn('Assignment creation failed: Title is required');
            throw new Error('Title is required and cannot be empty');
        }

        if (!dueDate) {
            logger.warn('Assignment creation failed: Due date is required');
            throw new Error('Due date is required');
        }

        if (new Date(dueDate) <= new Date()) {
            logger.warn('Assignment creation failed: Due date must be in the future');
            throw new Error('Due date must be in the future');
        }

        const assignment = new Assignment({
            title: title.trim(),
            description: description?.trim() || '',
            dueDate
        });
        await assignment.save();
        logger.info(`Assignment created: ${assignment._id}`);
        return assignment;
    }

    // get all submissions - for teachers
    async getAllSubmissions() {
        try {
            const submissions = await Submission.find()
                .populate('studentId', 'name email')
                .populate('partnerId', 'name email')
                .populate('assignmentId', 'title description dueDate')
                .exec();

            if (!submissions || submissions.length === 0) {
                logger.info('No submissions found');
                return [];
            }

            logger.info(`Fetched ${submissions.length} submissions`);
            return submissions;
        } catch (error: any) {
            logger.error(`Failed to fetch submissions: ${error.message}`);
            throw new Error('Failed to fetch submissions');
        }
    }

    // update a submission - for teachers
    async updateSubmission(studentId: string, assignmentId: string, grade: number, feedback: string) {
        if (!studentId || studentId.trim() === '') {
            logger.warn('Submission update failed: Student ID is required');
            throw new Error('Student ID is required');
        }

        if (!assignmentId || assignmentId.trim() === '') {
            logger.warn('Submission update failed: Assignment ID is required');
            throw new Error('Assignment ID is required');
        }

        if (grade < 0 || grade > 100) {
            logger.warn('Submission update failed: Grade must be between 0-100');
            throw new Error('Grade must be between 0 and 100');
        }

        try {
            const existingSubmission = await Submission.findOne({ studentId, assignmentId });
            if (!existingSubmission) {
                logger.warn(`Submission not found for student: ${studentId}, assignment: ${assignmentId}`);
                throw new Error('Submission not found');
            }
            
            const partner = existingSubmission.partnerId;
            const friends = partner ? [studentId, partner] : [studentId];

            for (const student of friends) {
                const submission = await Submission.findOneAndUpdate(
                    { studentId: student, assignmentId },
                    {
                        grade: grade,
                        feedback: feedback?.trim() || existingSubmission.feedback
                    },
                    { new: true }
                ).populate('studentId', 'name email')
                    .populate('assignmentId', 'title')
                    .exec();

                logger.info(`Submission updated: ${submission?._id}`);
                return submission;
            }
        } catch (error: any) {
            logger.error(`Submission update failed: ${error.message}`);
            throw error;
        }
    }

    // get averages - for teachers
     async getAverageGrades(): Promise<{ assignmentTitle: string; average: number }[]> {
        try {
            const allSubmissions = await this.getAllSubmissions();
            if (!allSubmissions || allSubmissions.length === 0) {
                logger.info('No submissions found for averages');
                return [];
            }
            
            const assignmentGroups: any = {};
            allSubmissions.forEach((submission: any) => {
                if (submission.isGraded) {
                    const assignmentId = submission.assignmentId._id.toString();
                    const assignmentTitle = submission.assignmentId.title;

                    if (!assignmentGroups[assignmentId]) {
                        assignmentGroups[assignmentId] = {
                            assignmentTitle,
                            grades: [],
                            sumGrades: 0,
                            countGrades: 0
                        };
                    }

                    assignmentGroups[assignmentId].grades.push(submission.grade);
                    assignmentGroups[assignmentId].sumGrades += submission.grade;
                    assignmentGroups[assignmentId].countGrades += 1;
                }
            });

            const averages = [];
            for (const assignmentId in assignmentGroups) {
                const group = assignmentGroups[assignmentId];
                const average = Math.round((group.sumGrades / group.countGrades) * 100) / 100;

                averages.push({
                    assignmentTitle: group.assignmentTitle,
                    average,
                });
            }
            
            if (averages.length === 0) {
                logger.info('No graded submissions found for averages');
                return [];
            }

            logger.info(`Calculated averages for ${averages.length} assignments`);
            return averages;
        } catch (error: any) {
            logger.error(`Failed to calculate averages: ${error.message}`);
            throw new Error('Failed to calculate averages');
        }
    }
}


