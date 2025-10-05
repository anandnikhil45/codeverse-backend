import { asyncHandler } from "../utils/asyncHandler.js";
import {ApiResponse} from "../utils/ApiResponse.js"
import {ApiError} from "../utils/ApiError.js"

import { getCodeChefStats } from "../services/Codechef.js";
import { getCodeforcesStats } from "../services/Codeforces.js";
import { getLeetCodeStats } from "../services/Leetcode.js";
import { User } from "../models/user.model.js";

const getPlatformStats = asyncHandler(async(req, res) => {
    const {platform, username} = req.params;

    if(!platform || !username){
        throw new ApiError(400, "Platform and username are required")
    }

    const user = await User.findById(req.user._id)
    if(!user) throw new ApiError(404, "User not found")

    // CRITICAL FIX: Verify the username matches the authenticated user's username
    const userPlatformUsername = user[`${platform}Username`];
    if(userPlatformUsername !== username) {
        throw new ApiError(403, `Username mismatch. Expected ${userPlatformUsername} but got ${username}`);
    }

    // Check if we have cached stats AND the username in cached stats matches
    const cachedStats = user[`${platform}Stats`];
    if (cachedStats && cachedStats.username === username) {
        return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                cachedStats,
                `${platform} stats fetched from database`
            )
        );
    }

    // If cached stats exist but username doesn't match, clear them
    if (cachedStats && cachedStats.username !== username) {
        user[`${platform}Stats`] = null;
    }

    // Fetch fresh data from API
    let data;
    if(platform.toLowerCase() === "codechef"){
        data = await getCodeChefStats(username)
    }
    else if(platform.toLowerCase() === "codeforces"){
        data = await getCodeforcesStats(username)
    }
    else if(platform.toLowerCase() === "leetcode"){
        data = await getLeetCodeStats(username)
    }
    else{
        throw new ApiError(400, "Invalid platform")
    }

    if(data?.error){
        throw new ApiError(500, data.error);
    }

    // Save the new stats
    user[`${platform}Stats`] = data 
    await user.save()   

    return res
    .status(200)
    .json(new ApiResponse(200, data, `${platform} stats fetched from API and saved to database`))

})


const refreshPlatformStats = asyncHandler(async (req, res) => {
    console.log("platform12334")
    const {platform} = req.params;

    if(!platform){
        throw new ApiError(400, "Platform is required")
    }

    const user = await User.findById(req.user._id)
    if(!user) throw new ApiError(404, "User not found")

    // Get the username from the authenticated user
    const username = user[`${platform}Username`];
    if(!username) {
        throw new ApiError(400, `${platform} username not found for this user`)
    }

    let newStats;
    if(platform.toLowerCase() === "leetcode"){
        newStats = await getLeetCodeStats(username)
    }else if(platform.toLowerCase() === "codeforces"){
        newStats = await getCodeforcesStats(username)
    }else if (platform.toLowerCase() === "codechef") {
        newStats = await getCodeChefStats(username);
    } else {
        console.log("Params not fetched")
        throw new ApiError(404, "Invalid platform")
    }

    if(newStats?.error){
        throw new ApiError(500, newStats.error);
    }

    // Update stats in database
    user[`${platform}Stats`] = newStats
    await user.save()

    return res
    .status(200)
    .json(new ApiResponse(
        200, 
        newStats,
        `${platform} stats refreshed successfully`
    ))
})


export {
    getPlatformStats,
    refreshPlatformStats
}