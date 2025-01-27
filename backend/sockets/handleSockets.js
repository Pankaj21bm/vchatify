let onlineUsers = [];
const activeCalls = {};
const videoCallDurations = {};
const handleSocketQueries = (io, socket) => {
    console.log("Socket ", socket.id, " Connected to socket.io");
    socket.on("setup", (userData) => {
        socket.join(userData._id);

        const existingUser = onlineUsers.find((user) => user.userId === userData._id);
        if (existingUser) {
            existingUser.socketId = socket.id;
        }
        else {
            onlineUsers.push({
                userId: userData._id,
                name: userData.name,
                socketId: socket.id,
            })
        }
        console.log(onlineUsers)
        socket.emit("connected", socket.id);
    });

    socket.off("setup", () => {
        console.log("User disconnected");
        socket.leave(userData._id);
    });

    socket.on("disconnect", () => {
        console.log("Socket disconnected");
        onlineUsers = onlineUsers.filter((user) => user.socketId !== socket.id)
        console.log(onlineUsers)
        socket.leaveAll();
    });
}

const handleChatSocketQueries = (io, socket) => {
    socket.on("join chat", (roomId) => {
        socket.join(roomId);
        console.log(`user ${socket.id} Joined Room: ` + roomId);
    });

    socket.on("typing", (room) => socket.in(room._id).emit("typing", room));

    socket.on("stop typing", (room) => socket.in(room._id).emit("stop typing", room));

    socket.on("new message", (newMessageRecieved) => {
        console.log("new message sent");
        var chat = newMessageRecieved.chat;
        if (!chat.users) return console.log("Some error occured");
        socket.to(chat._id).emit("message received", newMessageRecieved);
    });
}

const handleCallSocketQueries = (io, socket) => {
    // Handle incoming call offers
    socket.on("offerCall-video", ({ to, signalData, from, name }) => {
        let userSocketData = onlineUsers.find((user) => user.userId === to);
        if (userSocketData) {
            io.to(userSocketData.socketId).emit("offerCall-video", { signal: signalData, from, name });
        } else {
            io.to(socket.id).emit("userOffline");
        }
    });

    socket.on("answerCall", (data) => {
        io.to(data.to).emit("answerCall", data.signal);
        videoCallDurations[data.from.toString() + data.to.toString()] = Date.now();
        videoCallDurations[data.to.toString() + data.from.toString()] = Date.now();
    });

    socket.on("send-candidate-from-caller-video", (data) => {
        let userSocketData = onlineUsers.find((user) => user.userId === data.to);
        if (userSocketData) {
            io.to(userSocketData.socketId).emit("receive-candidate-from-caller-video", { from: data.from, to: userSocketData.socketId, candidate: data.candidate });
        } else {
            io.to(socket.id).emit("userOffline");
        }
    });

    socket.on("send-candidate-from-receiver-video", (data) => {
        io.to(data.to).emit("receive-candidate-from-receiver-video", { from: data.from, to: data.to, candidate: data.candidate });
    });

    socket.on("cut-call-video", (data) => {
        // const duration = Date.now() - videoCallDurations[data.from.toString() + data.to.toString()];
        // console.log(duration / 1000 + " seconds")
        io.to(data.to).emit("cut-call-video", { from: data.from });
        io.to(data.from).emit("cut-call-video", { from: data.to });

    });
}
const handleVoiceCallSocketQueries = (io, socket) => {
    socket.on("offerCall-voice", ({ to, signalData, from, name, photo }) => {
        let userSocketData = onlineUsers.find((user) => user.userId === to);
        if (userSocketData) {
            io.to(userSocketData.socketId).emit("offerCall-voice", { signal: signalData, from, name, photo });
        } else {
            io.to(socket.id).emit("userOffline");
        }
    });

    socket.on("answerCall-voice", (data) => {
        io.to(data.to).emit("answerCall-voice", data.signal);
        activeCalls[data.from.toString() + data.to.toString()] = Date.now();
        activeCalls[data.to.toString() + data.from.toString()] = Date.now();
    });

    socket.on("send-candidate-from-caller-voice", (data) => {
        let userSocketData = onlineUsers.find((user) => user.userId === data.to);
        if (userSocketData) {
            io.to(userSocketData.socketId).emit("receive-candidate-from-caller-voice", { from: data.from, to: userSocketData.socketId, candidate: data.candidate });
        } else {
            io.to(socket.id).emit("userOffline");
        }
    });

    socket.on("send-candidate-from-receiver-voice", (data) => {
        io.to(data.to).emit("receive-candidate-from-receiver-voice", { from: data.from, to: data.to, candidate: data.candidate });
    });

    socket.on("cut-call-voice", (data) => {
        // const duration = Date.now() - activeCalls[data.from.toString() + data.to.toString()];
        // console.log(duration / 1000 + " seconds")
        io.to(data.to).emit("cut-call-voice", { from: data.from });
        io.to(data.from).emit("cut-call-voice", { from: data.to });

    });
}
export { handleSocketQueries, handleChatSocketQueries, handleCallSocketQueries, handleVoiceCallSocketQueries };