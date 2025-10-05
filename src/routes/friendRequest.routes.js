import express from "express";
import { 
    sendFriendRequest, 
    acceptFriendRequest, 
    declineFriendRequest, 
    getPendingRequests, 
    cancelFriendRequest, 
    getFriendsList, 
    unfriend
} from "../controllers/friendRequest.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/send", verifyJWT, sendFriendRequest);
router.post("/accept", verifyJWT, acceptFriendRequest);
router.post("/decline", verifyJWT, declineFriendRequest);
router.get("/pending", verifyJWT, getPendingRequests);
router.post("/cancel", verifyJWT, cancelFriendRequest);
router.get("/list", verifyJWT, getFriendsList);
router.post("/remove", verifyJWT, unfriend)

export default router;