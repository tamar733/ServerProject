import mongoose, { Schema, Document } from 'mongoose';

export interface ISubmission extends Document {
    assignmentId: string;
    studentId: string;
    githubLink: string;
    partnerId?: string;
    grade?: number;
    feedback?: string;
    isGraded: boolean;
}

const submissionSchema = new Schema({
    assignmentId: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
    studentId: { type: String, ref: 'User', required: true },
    githubLink: { type: String, required: true },
    partnerId: { type: String, ref: 'User' },
    grade: { type: Number },
    feedback: { type: String },
    createdAt: {
        type: Date,
        default: Date.now
    }
},
{
    toJSON: {
        virtuals: true,
        transform: (_doc, ret: any) => {
            delete ret._id;
            delete ret.__v;
            return ret;
        }
    }
});

submissionSchema.virtual('isGraded').get(function() {
    return this.grade != null && this.grade !== undefined;
});
export const Submission = mongoose.model('Submission', submissionSchema);
