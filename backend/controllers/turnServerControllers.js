import asyncHandler from "express-async-handler";
import axios from 'axios'

const turnCredentials = asyncHandler(async (req, res) => {
    let api;
    try {
        api = process.env.TURN_API;
        const creds = [
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
            { urls: "stun:stun3.l.google.com:19302" },
            { urls: "stun:stun4.l.google.com:19302" }
        ];

        res.send(creds);
    } catch (error) {
        res.status(200).send({ data: [] });
        throw new Error("Not authorized, credentials failed");
    }
});
export { turnCredentials };