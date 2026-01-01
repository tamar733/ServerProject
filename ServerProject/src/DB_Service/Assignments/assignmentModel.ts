import mongoose, {Schema, Document} from 'mongoose';

export interface IAssignment extends Document {
    title: string;
    description: string;
    dueDate: Date;
}
  
const assignmentSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String },
    dueDate: {
        type: Date,
        required: true,
        validate: {
            validator: function(value: Date) {
                return value > new Date();
            },
            message: 'Due date must be in the future'
        }
    },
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

assignmentSchema.virtual('isOpen').get(function() {
    const now = new Date();
    return now < this.dueDate;
});
export const Assignment = mongoose.model('Assignment', assignmentSchema);
