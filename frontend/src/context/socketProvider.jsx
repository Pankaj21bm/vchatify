import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import { ChatState } from "../context/chatProvider";

const SocketContext = createContext();

let socket;

const SocketProvider = ({ children }) => {
  const { user } = ChatState();
  //socket related provider
  const [mySocketId, setMySocketId] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);

  //videoCall related provider
  const [videoStream, setVideoStream] = useState(null);
  const [callActive, setCallActive] = useState(false);
  const [callerSignal, setCallerSignal] = useState(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [videoCallDuration, setvideoCallDuration] = useState(0);
  
  const connectionRefVideo = useRef();
  const otherDataRefVideo = useRef();
  const remoteUserSocketIdVideo = useRef();
  const videoIntervalRef = useRef();

  //voiceCall related provider
  const [voiceStream, setVoiceStream] = useState(null);
  const [voiceCallActive, setVoiceCallActive] = useState(false);
  const [audioCallerSignal, setAudioCallerSignal] = useState(null);
  const [audioCallAccepted, setAudioCallAccepted] = useState(false);
  const [voiceCallDuration, setVoiceCallDuration] = useState(0);
  
  const connectionRefVoice = useRef();
  const otherDataRefVoice = useRef();
  const remoteUserSocketIdAudio = useRef();
  const voiceIntervalRef = useRef();

  useEffect(() => {
    if (!socketConnected && user) {
      socket = io(import.meta.env.VITE_APP_BACKEND_URL);
      socket.emit("setup", user);
      socket.on("connected", (socketId) => {
        setSocketConnected(true);
        setMySocketId(socketId)
      });

      const handleIncomingCall = ({ from, signal, ...other }) => {
        otherDataRefVoice.current = other;
        remoteUserSocketIdAudio.current = from;
        setVoiceCallActive(true);
        setAudioCallerSignal(signal);
      };
      socket.on("offerCall-voice", handleIncomingCall);

      const handleVideoIncomingCall = ({ from, signal, ...other }) => {
        otherDataRefVideo.current = other
        remoteUserSocketIdVideo.current = from;
        setCallActive(true);
        setCallerSignal(signal);
      };
      socket.on("offerCall-video", handleVideoIncomingCall);

      return () => {
        socket.off("offerCall-voice", handleIncomingCall);
        socket.off("offerCall-video", handleVideoIncomingCall);
      };
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    }
  }, [user]);

  useEffect(() => {
    if (audioCallAccepted) {
      voiceIntervalRef.current = setInterval(() => {
        setVoiceCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(voiceIntervalRef.current);
      setVoiceCallDuration(0);
    }

    return () => clearInterval(voiceIntervalRef.current);
  }, [audioCallAccepted]);

  useEffect(() => {
    if (callAccepted) {
      videoIntervalRef.current = setInterval(() => {
        setvideoCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(videoIntervalRef.current);
      setvideoCallDuration(0);
    }

    return () => clearInterval(videoIntervalRef.current);
  }, [callAccepted]);

  return (
    <SocketContext.Provider value={{
      socket, mySocketId, setMySocketId, socketConnected, setSocketConnected, callActive, setCallActive,
      callerSignal, setCallerSignal, callAccepted, setCallAccepted, voiceCallActive, setVoiceCallActive, audioCallerSignal, setAudioCallerSignal,
      audioCallAccepted, setAudioCallAccepted, remoteUserSocketIdAudio, connectionRefVoice, voiceStream, setVoiceStream, videoStream, setVideoStream,
      connectionRefVideo, remoteUserSocketIdVideo, otherDataRefVoice, otherDataRefVideo, voiceCallDuration, setVoiceCallDuration, voiceIntervalRef,
      videoCallDuration, setvideoCallDuration, videoIntervalRef
    }}>
      {children}
    </SocketContext.Provider>
  );
};

const SocketState = () => {
  return useContext(SocketContext);
};
export { SocketState };
export default SocketProvider;
