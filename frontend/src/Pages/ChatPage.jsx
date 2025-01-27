import React, { useEffect, useState } from "react";
import { ChatState } from "../context/chatProvider.jsx";
import { Box } from "@chakra-ui/react";
import SideDrawer from "../Components/SideDrawer.jsx";
import ChatBox from "../Components/ChatBox.jsx";
import MyChats from "../Components/MyChats.jsx";
import { SocketState } from "../context/socketProvider.jsx";

const ChatPage = () => {
  const { user } = ChatState();
  const { socket } = SocketState();
  const [fetchAgain, setFetchAgain] = useState(false);

  return (
    <div style={{ width: "100%", overflowY: "auto", height: "100vh" }}>
      {user && socket && <SideDrawer fetchAgain={fetchAgain}
        setFetchAgain={setFetchAgain}></SideDrawer>}
      <Box
        display={"flex"}
        justifyContent={"space-between"}
        width={"100%"}
        height={"92vh"}
        p="10px"
      >
        {user && socket && <MyChats fetchAgain={fetchAgain}></MyChats>}
        {user && socket && (
          <ChatBox
            fetchAgain={fetchAgain}
            setFetchAgain={setFetchAgain}
          ></ChatBox>
        )}
      </Box>
    </div>
  );
};

export default ChatPage;
