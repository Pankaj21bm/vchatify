import asyncHandler from "express-async-handler";
import axios from 'axios'

const turnCredentials = asyncHandler(async (req, res) => {
    let api;
    try {
        api = process.env.TURN_API;
        const creds = [
            {
                "urls": "stun:stun.relay.metered.ca:80"
            },
            {
                "urls": "turn:global.relay.metered.ca:80",
                "username": "15cb219de799cb3e4bfd00ad",
                "credential": "WSNwT2hDHyAdfThi"
            },
            {
                "urls": "turn:global.relay.metered.ca:80?transport=tcp",
                "username": "15cb219de799cb3e4bfd00ad",
                "credential": "WSNwT2hDHyAdfThi"
            },
            {
                "urls": "turn:global.relay.metered.ca:443",
                "username": "15cb219de799cb3e4bfd00ad",
                "credential": "WSNwT2hDHyAdfThi"
            },
            {
                "urls": "turns:global.relay.metered.ca:443?transport=tcp",
                "username": "15cb219de799cb3e4bfd00ad",
                "credential": "WSNwT2hDHyAdfThi"
            }
        ];

        // const response =
        //     await axios.get(`https://vchatify.metered.live/api/v1/turn/credentials?apiKey=${api}`);
        
        res.send(creds);
    } catch (error) {
        res.status(200).send({data:[]});
        throw new Error("Not authorized, credentials failed");
    }
});
export { turnCredentials };