import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {User} from "../models/user.model.js"; 

// 🔹 Generate Tokens
const generateAccessAndRefereshTokens = async (userId) => {
  try {
    const user = await User.findById(userId);

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while generating refresh and access token"
    );
  }
};

// 🔹 Register User
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, username, password, gender, codeforcesUsername, codechefUsername, leetcodeUsername } = req.body;

  if ([fullName, email, username, password, gender, codeforcesUsername, codechefUsername, leetcodeUsername].some((field) => field?.trim() === "")) {
    throw new ApiError(400, "All fields are required");
  }

  const existedUser = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (existedUser) {
    throw new ApiError(409, "User with email or username already exists");
  }

  const maleProfilePhoto = `https://avatar.iran.liara.run/public/boy?username=${username}`;
  const femaleProfilePhoto = `https://avatar.iran.liara.run/public/girl?username=${username}`;

  const user = await User.create({
    fullName,
    email,
    password,
    gender,
    username: username.toLowerCase(),
    avatar: gender === "male" ? maleProfilePhoto : femaleProfilePhoto,
    codeforcesUsername,
    leetcodeUsername,
    codechefUsername,
  });

  const createdUser = await User.findById(user._id).select("-password -refreshToken");

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong while registering the user");
  }

  return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User registered successfully"));
});

// 🔹 Login User
const loginUser = asyncHandler(async (req, res) => {
  const { email, username, password } = req.body;

  if (!username || !email) {
    throw new ApiError(400, "username or password is required");
  }

  const user = await User.findOne({ $or: [{ username }, { email }] });

  if (!user) {
    throw new ApiError(401, "Invalid user credentials");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid user credentials");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefereshTokens(user._id);

  const loggedInUser = await User.findById(user._id).select("-password -refreshToken");

  const options = { httpOnly: true, secure: true };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        { user: loggedInUser, accessToken, refreshToken },
        "User logged in successfully"
      )
    );
});

// 🔹 Logout User
const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    { $unset: { refreshToken: 1 } }, // removes refreshToken field
    { new: true }
  );

  const options = { httpOnly: true, secure: true };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

// 🔹 Update Platform Usernames
const updatePlatformUsernames = asyncHandler(async (req, res) => {
  const { codeforces, leetcode, codechef } = req.body;

  if (![codeforces, leetcode, codechef].some(Boolean)) {
    throw new ApiError(400, "At least one platform must be provided");
  }

  const updateFields = {};
  if (codeforces) updateFields.codeforcesUsername = codeforces.trim();
  if (codechef) updateFields.codechefUsername = codechef.trim();
  if (leetcode) updateFields.leetcodeUsername = leetcode.trim();

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updateFields },
    { new: true }
  ).select("-password -refreshToken");

  if (!updatedUser) {
    throw new ApiError(401, "User not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedUser, "Platform usernames updated successfully")
    );
});

// 🔹 Get All Users
const getAllUsers = asyncHandler(async (req, res) => {
  // get logged in user with friends populated
  const loggedInUser = await User.findById(req.user._id).populate("friends", "_id");

  // extract friend IDs into a Set for quick lookup
  const friendIds = new Set(loggedInUser.friends.map((f) => f._id.toString()));

  // fetch all other users
  const users = await User.find({ _id: { $ne: req.user._id } }).select(
    "username avatar email"
  );

  // attach isFriend field
  const usersWithFriendFlag = users.map((user) => ({
    _id: user._id,
    username: user.username,
    avatar: user.avatar,
    email: user.email,
    isFriend: friendIds.has(user._id.toString()), // ✅ true if already friend
  }));

  return res
    .status(200)
    .json(new ApiResponse(200, usersWithFriendFlag, "Users fetched successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  if (!req.user) {
      throw new ApiError(440, "User not found")
  }

  res.status(200).json(
    new ApiResponse(200, req.user, "User fetched successfully")
  );
});


export {
  registerUser,
  loginUser,
  logoutUser,
  updatePlatformUsernames,
  getAllUsers,
  getCurrentUser
};
