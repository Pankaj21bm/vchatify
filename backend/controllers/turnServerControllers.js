import asyncHandler from "express-async-handler";

const turnCredentials = asyncHandler(async (req, res) => {
    let api;
    try {
        api = process.env.TURN_API;
        const response =
            await fetch(`https://vchatify.metered.live/api/v1/turn/credentials?apiKey=${api}`);
        const iceServers = await response.json();
        res.send(iceServers);
    } catch (error) {
        res.status(401);
        throw new Error("Not authorized, credentials failed");
    }
});
export { turnCredentials };