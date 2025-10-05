import mongoose, { Schema } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const userSchema = new Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true
        },
        avatar: {
            type: String, // Cloudinary URL
            required: true,
        },
        gender: {
            type: String,
            required: true
        },
        password: {
            type: String,
            required: [true, 'Password is required']
        },
        refreshToken: {
            type: String
        },

        // New fields for platform usernames
        codeforcesUsername: {
            type: String,
            trim: true,
            default: ""
        },
        codechefUsername: {
            type: String,
            trim: true,
            default: ""
        },
        leetcodeUsername: {
            type: String,
            trim: true,
            default: ""
        },

        // leetcodeStats: {
        //     ranking: { type: Number, default: null }, // global ranking
        //     reputation: { type: Number, default: null }, // LeetCode reputation
        //     totalSolved: { type: Number, default: 0 },
        //     easySolved: { type: Number, default: 0 },
        //     mediumSolved: { type: Number, default: 0 },
        //     hardSolved: { type: Number, default: 0 },
      
        //     contestRating: { type: Number, default: null },
        //     contestRank: { type: Number, default: null },
        //     contestAttended: { type: Number, default: 0 },
        //     contestTopPercentage: { type: Number, default: null },
      
        //     contests: [
        //       {
        //         contestName: String,
        //         contestId: String,
        //         rank: Number,
        //         rating: Number,
        //         trend: { type: String, enum: ["up", "down", "stable"], default: "stable" },
        //         date: Date,
        //       },
        //     ],
      
        //     lastFetched: { type: Date, default: Date.now },
        // },

        leetcodeStats: {type: Object, default: null},
        codeforcesStats: { type: Object, default: null },
        codechefStats: { type: Object, default: null },
        friends: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();

    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Compare password
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Generate access token
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    );
};

// Generate refresh token
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    );
};

export const User = mongoose.model("User", userSchema);
