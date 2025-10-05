import mongoose, {Schema} from "mongoose";

const cpProfile = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        platform: {
            type: String,
            required: true
        },
        username: {
            type: String,
            required: true
        },
        rating: Number,
        problemsSolved: Number,
        contests: [
            {
                name: String,
                rank: Number,
                ratingChange: Number,
                date: Date
            }
        ],
        lastFetched: {
            type: Date,
            default: Date.now
        }
    },
    {timestamps: true}
)

export const CPProfile = mongoose.model("CPProfile", cpProfile)

