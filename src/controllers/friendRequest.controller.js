import { FriendRequest } from "../models/friendRequest.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import {ApiResponse} from  "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


// Send Request
const sendFriendRequest = asyncHandler(async (req, res) => {
    const {receiverId} = req.body
    
    if(!receiverId){
        throw new ApiError(400, "Receiver Id required")
    }

    if(receiverId === req.user._id.toString()){
        throw new ApiError(400, "You can't send request to yourself")
    }

    const alreadyFriends = await User.findOne({
        _id: req.user._id,
        friends: receiverId
    }) || await User.findOne({
        _id: receiverId,
        friends: req.user._id
    })

    if(alreadyFriends){
        throw new ApiError(400, "Already friends")
    }

    const existingRequest = await FriendRequest.findOne({
        sender: req.user._id,
        receiver: receiverId,
        status: "pending"
    })

    if(existingRequest){
        throw new ApiError(400, "Request already sent")
    }

    const reverseRequest = await FriendRequest.findOne({
        sender: receiverId,
        receiver: req.user._id,
        status: "pending"
    });

    if (reverseRequest) {
        throw new ApiError(400, "This user has already sent you a friend request");
    }

    await FriendRequest.create({sender: req.user._id, receiver: receiverId, status: "pending"})

    return res
    .status(200)
    .json(new ApiResponse(
        200,
        {},
        "Friend request sent"
    ))
})


// Accept request
const acceptFriendRequest = asyncHandler(async(req, res) => {
    const {requestId} = req.body
    
    const request = await FriendRequest.findById(requestId)
    if(!request){
        throw new ApiError(404, "Request not found");
    }

    if(request.receiver.toString() !== req.user._id.toString()){
        throw new ApiError(400, "You cant accept this request")
    }

    if (request.status !== "pending") {
        throw new ApiError(400, "This request has already been handled");
    }

    await User.findByIdAndUpdate(request.sender, {$addToSet: {friends: request.receiver}});
    await User.findByIdAndUpdate(request.receiver, {$addToSet: {friends: request.sender}})

    await FriendRequest.findByIdAndDelete(requestId);

    return res
    .status(200)
    .json(
        new ApiResponse(200, {}, "Friend request accepted")
    )
})


// Decline request
const declineFriendRequest = asyncHandler(async (req, res) => {
    const {requestId} = req.body

    const request = await FriendRequest.findById(requestId)
    if(!request){
        throw new ApiError(400, "Request not found")
    }

    if(request.receiver.toString() !== req.user._id.toString()){
        throw new ApiError(400, "You cannot decline the request")
    }

    if (request.status !== "pending") {
        throw new ApiError(400, "This request has already been handled");
    }

    await FriendRequest.findByIdAndDelete(requestId);

    return res
    .status(200)
    .json(
        new ApiResponse(
            200, {}, "Friend request declined and removed"
        )
    )
})


// Get pending requests
const getPendingRequests = asyncHandler(async (req, res) => {
    const requests = await FriendRequest.find({
        receiver: req.user._id,
        status: "pending"
    }).populate("sender", "username avatar");

    res.status(200).json(new ApiResponse(200, requests, "Pending requests fetched"));
});


// Cancel sent request
const cancelFriendRequest = asyncHandler(async (req, res) => {
    const { requestId } = req.body;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
        throw new ApiError(404, "Request not found");
    }

    if (request.sender.toString() !== req.user._id.toString()) {
        throw new ApiError(400, "You cannot cancel a request you didn't send");
    }

    if (request.status !== "pending") {
        throw new ApiError(400, "This request has already been handled");
    }

    await FriendRequest.findByIdAndDelete(requestId);

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Friend request cancelled successfully"));
});


// Get user's friend list
const getFriendsList = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
        .populate("friends", "username avatar email") // populate only necessary fields
        .select("friends");

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, user.friends, "Friends list fetched successfully"));
});


// unfriend
export const unfriend = async (req, res) => {
try {
    const { friendId } = req.body;
    const userId = req.user._id; // assuming verifyJWT sets req.user

    if (!friendId) {
    return res.status(400).json({ success: false, message: "Friend ID is required" });
    }

    // Remove friend from current user
    await User.findByIdAndUpdate(userId, {
    $pull: { friends: friendId },
    });

    // Remove current user from friend's list
    await User.findByIdAndUpdate(friendId, {
    $pull: { friends: userId },
    });

    return res.status(200).json({
    success: true,
    message: "Friend removed successfully",
    });
} catch (error) {
    console.error("Error in unfriend:", error);
    return res.status(500).json({
    success: false,
    message: "Server error while removing friend",
    });
}
};




export {
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    getPendingRequests,
    cancelFriendRequest,
    getFriendsList
}