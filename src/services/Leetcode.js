// services/leetcode.service.js
import axios from "axios";
import { ApiError } from "../utils/ApiError.js";

// Helper for LeetCode GraphQL
const fetchFromLeetCode = async (query, variables = {}) => {
  try {
    const res = await axios.post(
      "https://leetcode.com/graphql",
      { query, variables },
      { headers: { "Content-Type": "application/json" } }
    );
    return res.data.data;
  } catch (err) {
    throw new ApiError(500, "Failed to fetch from LeetCode API");
  }
};

export const getLeetCodeStats = async (username) => {
  // Profile Query
  const profileQuery = `
    query getUserProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          reputation
          ranking
          starRating
        }
        submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
          }
        }
      }
    }
  `;

  // Contest Query
  const contestQuery = `
    query userContestRankingInfo($username: String!) {
      userContestRanking(username: $username) {
        attendedContestsCount
        rating
        globalRanking
        topPercentage
      }
      userContestRankingHistory(username: $username) {
        contest {
          title
          startTime
        }
        rating
        ranking
        attended
        trendDirection
      }
    }
  `;

  const profileData = await fetchFromLeetCode(profileQuery, { username });
  const contestData = await fetchFromLeetCode(contestQuery, { username });

  if (!profileData?.matchedUser) {
    throw new ApiError(404, "LeetCode user not found");
  }

  const submissionStats = profileData.matchedUser.submitStatsGlobal.acSubmissionNum;
  const solved = {
    totalSolved: submissionStats.find((d) => d.difficulty === "All")?.count || 0,
    easySolved: submissionStats.find((d) => d.difficulty === "Easy")?.count || 0,
    mediumSolved: submissionStats.find((d) => d.difficulty === "Medium")?.count || 0,
    hardSolved: submissionStats.find((d) => d.difficulty === "Hard")?.count || 0,
  };

  const contests = (contestData?.userContestRankingHistory || [])
    .filter((c) => c.attended)
    .map((c) => ({
      contestName: c.contest.title,
      contestId: c.contest.title.replace(/\s+/g, "-").toLowerCase(),
      rank: c.ranking,
      rating: c.rating,
      trend: c.trendDirection,
      date: new Date(c.contest.startTime * 1000),
    }));

  return {
    username: profileData.matchedUser.username,
    ranking: profileData.matchedUser.profile.ranking,
    reputation: profileData.matchedUser.profile.reputation,
    starRating: profileData.matchedUser.profile.starRating,
    solved,
    contestRating: contestData?.userContestRanking?.rating || null,
    contestRank: contestData?.userContestRanking?.globalRanking || null,
    contestAttended: contestData?.userContestRanking?.attendedContestsCount || 0,
    contestTopPercentage: contestData?.userContestRanking?.topPercentage || null,
    contests,
    lastFetched: new Date(),
  };
};
