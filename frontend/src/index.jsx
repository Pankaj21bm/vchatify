import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import React from "react";
import { ChakraProvider } from "@chakra-ui/react";
import ChatProvider from "./context/chatProvider.jsx";
import { BrowserRouter } from "react-router-dom";
import SocketProvider from './context/socketProvider.jsx';

createRoot(document.getElementById('root')).render(
  <BrowserRouter >
    <ChatProvider>
      <SocketProvider>
        <ChakraProvider>
          <App />
        </ChakraProvider>
      </SocketProvider>
    </ChatProvider>
  </BrowserRouter>
)
