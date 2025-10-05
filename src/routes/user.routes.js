import { Router } from "express";
import { 
    getAllUsers, 
    getCurrentUser, 
    loginUser, 
    logoutUser, 
    registerUser,  
    updatePlatformUsernames 
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router()

router.route("/register").post(registerUser)
router.route("/login").post(loginUser)

// secured routes
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/platform-usernames").put(verifyJWT, updatePlatformUsernames)
router.route("/all").get(verifyJWT, getAllUsers)
router.route("/getCurrentUser").get(verifyJWT, getCurrentUser)
// router.route("/search").get(verifyJWT, searchUsers)
// router.route("/suggestions").get(verifyJWT, getFriendSuggestions)
// router.router("/:userId/mutual-friends").get(verifyJWT, getMutualFriends)

export default router