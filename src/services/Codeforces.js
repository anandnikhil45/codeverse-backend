// Example service/Codeforces.js
import axios from "axios";

export const getCodeforcesStats = async (username) => {
  const userInfoRes = await axios.get(`https://codeforces.com/api/user.info?handles=${username}`);
  const contestsRes = await axios.get(`https://codeforces.com/api/user.rating?handle=${username}`);
  const submissionsRes = await axios.get(`https://codeforces.com/api/user.status?handle=${username}`);

  const userInfo = userInfoRes.data.result[0];
  const contests = contestsRes.data.result;

  // Count unique problems solved
  const solvedProblems = new Set();
  submissionsRes.data.result.forEach((sub) => {
    if (sub.verdict === "OK") {
      solvedProblems.add(`${sub.problem.contestId}-${sub.problem.index}`);
    }
  });

  return {
    username: userInfo.handle,
    currentRating: userInfo.rating || "Unrated",
    maxRating: userInfo.maxRating || "Unrated",
    rank: userInfo.rank || "unrated",
    maxRank: userInfo.maxRank || "unrated",
    contribution: userInfo.contribution,
    friendOfCount: userInfo.friendOfCount,
    registrationTime: new Date(userInfo.registrationTimeSeconds * 1000),
    contestsAttended: contests.length,
    contests: contests.map(c => ({
      contestName: c.contestName,
      rank: c.rank,
      ratingChange: c.newRating - c.oldRating,
      date: new Date(c.ratingUpdateTimeSeconds * 1000)
    })),
    totalProblemsSolved: solvedProblems.size
  };
};
