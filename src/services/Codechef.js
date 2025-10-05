// backend/src/services/codechef.js
import puppeteer from "puppeteer";

export async function getCodeChefStats(username) {
    const profileUrl = `https://www.codechef.com/users/${username}`;

    const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();

    let apiData = null;

    // Listen for API/XHR calls
    page.on("response", async (response) => {
        try {
            const url = response.url();
            // CodeChef uses this endpoint for user profile stats
            if (url.includes(`/users/${username}`) && response.request().resourceType() === "xhr") {
                const data = await response.json();
                apiData = data;
            }
        } catch (err) {
            // Ignore non-JSON responses
        }
    });

    await page.goto(profileUrl, { waitUntil: "networkidle2", timeout: 0 });

    // Wait up to 10 seconds for API data to arrive
    const start = Date.now();
    while (!apiData && Date.now() - start < 10000) {
        await new Promise(r => setTimeout(r, 200));
    }

    await browser.close();

    if (!apiData) {
        throw new Error("Unable to fetch CodeChef data from API");
    }

    // Extract data (adjust keys if CodeChef changes JSON structure)
    const rating = apiData?.currentRating ?? "N/A";
    const stars = apiData?.stars ?? "N/A";
    const globalRank = apiData?.globalRank ?? "N/A";
    const countryRank = apiData?.countryRank ?? "N/A";
    const fullySolved = apiData?.fullySolvedCount ?? 0;
    const partiallySolved = apiData?.partiallySolvedCount ?? 0;

    return {
        username,
        rating: String(rating).replace(/[^\d]/g, ""), // remove ?i etc.
        stars,
        globalRank,
        countryRank,
        fullySolved,
        partiallySolved
    };
}
