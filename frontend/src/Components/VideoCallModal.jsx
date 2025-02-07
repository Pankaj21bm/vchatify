// import { Modal, ModalOverlay, ModalContent, Box, Button, Spinner, Text, useToast } from "@chakra-ui/react";
// import { useEffect, useRef, useState } from "react";
// import { ChatState } from "../context/chatProvider";
// import { BsMicMute, BsMic } from "react-icons/bs";
// import { BiVideo, BiVideoOff } from "react-icons/bi";
// import endCallIcon from "../assets/endCallIcon.png";
// import { SocketState } from "../context/socketProvider";
// import axios from "axios";

// const VideoCallModal = ({ isOpen, onClose, selectedUser, }) => {
//   const {
//     socket, mySocketId, setCallActive,
//     callerSignal, setCallerSignal, callAccepted, setCallAccepted, videoStream, setVideoStream, otherDataRefVideo, connectionRefVideo, remoteUserSocketIdVideo,
//     videoCallDuration, setvideoCallDuration, videoIntervalRef } = SocketState();
//   const { user } = ChatState();
//   const [isConnecting, setIsConnecting] = useState(false);
//   const [isMicOn, setIsMicOn] = useState(true);
//   const [isVideoOn, setIsVideoOn] = useState(true);
//   const [iceServers, setIceServers] = useState([]);
//   const myVideo = useRef();
//   const userVideo = useRef();
//   const toast = useToast();


//   const getTurnCredentials = async () => {
//     try {
//       const response = await axios.get(
//         `${import.meta.env.VITE_APP_BACKEND_URL}/api/turn/credentials`);
//       return response.data;
//     } catch (error) {
//       console.error("Failed to fetch TURN credentials:", error);
//       return [];
//     }
//   };

//   const formatDuration = (seconds) => {
//     const hrs = Math.floor(seconds / 3600);
//     const mins = Math.floor((seconds % 3600) / 60);
//     const secs = seconds % 60;
//     return [
//       hrs.toString().padStart(2, '0'),
//       mins.toString().padStart(2, '0'),
//       secs.toString().padStart(2, '0')
//     ].join(':');
//   };

//   const initMediaStream = async () => {
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({
//         audio: { noiseSuppression: true, echoCancellation: true },
//         video: { width: 1280, height: 720 }
//       });
//       setVideoStream(stream);
//       myVideo.current.srcObject = stream;
//     } catch (error) {
//       console.error("Media access error:", error);
//       handleCallCut();
//     }
//   };


//   const handleCallCut = () => {
//     socket.emit("cut-call-video", { from: socket.id, to: remoteUserSocketIdVideo.current });
//     handleCallCutHelper();
//   }

//   const handleCallCutHelper = () => {
//     if (connectionRefVideo.current) {
//       connectionRefVideo.current.close();
//       connectionRefVideo.current = null;
//     }
//     if (videoStream) {
//       videoStream.getTracks().forEach((track) => track.stop());
//       setVideoStream(null);
//     }
//     setCallAccepted(false);
//     setCallerSignal(null);
//     setCallActive(false);
//     setIsConnecting(false);
//     setvideoCallDuration(0);
//     clearInterval(videoIntervalRef.current);
//   }

//   const toggleMute = () => {
//     if (videoStream) {
//       const audioTrack = videoStream.getAudioTracks()[0];
//       audioTrack.enabled = !audioTrack.enabled;
//       setIsMicOn(!audioTrack.enabled);
//     }
//   };

//   const toggleVideo = () => {
//     if (videoStream) {
//       const videoTrack = videoStream.getVideoTracks()[0];
//       videoTrack.enabled = !videoTrack.enabled;
//       setIsVideoOn(!videoTrack.enabled);
//     }
//   };

//   const createPeerConnection = (isCaller, targetId) => {
//     if (!iceServers.length) {
//       console.error("ICE servers not initialized");
//       return null;
//     }

//     const peer = new RTCPeerConnection({ iceServers });
//     connectionRefVideo.current = peer;

//     videoStream?.getTracks().forEach(track => peer.addTrack(track, videoStream));

//     peer.onicecandidate = ({ candidate }) => {
//       if (candidate) {
//         socket.emit(isCaller ? "candidate-from-caller-video" : "candidate-from-receiver-video", {
//           to: targetId,
//           candidate,
//           from: socket.id
//         });
//       }
//     };

//     peer.ontrack = (event) => {
//       if (event.streams.length > 0) {
//         userVideo.current.srcObject = event.streams[0];
//       }
//     };

//     peer.oniceconnectionstatechange = () => {
//       if (peer.iceConnectionState === 'failed' || peer.iceConnectionState === 'disconnected') {
//         handleCallCut();
//       }
//     };

//     return peer;
//   };

//   const cleanupPeerConnection = () => {
//     if (connectionRefVideo.current) {
//       connectionRefVideo.current.close();
//       connectionRefVideo.current = null;
//     }
//     if (videoStream) {
//       videoStream.getTracks().forEach((track) => track.stop());
//       setVideoStream(null);
//     }
//   };

//   const callUser = async (id) => {
//     if (!videoStream) {
//       await initMediaStream();
//     }
//     setIsConnecting(true);
//     const peer = createPeerConnection(true, id);
//     if (!peer) return;

//     peer.createOffer().then((offer) => {
//       peer.setLocalDescription(offer).catch(err => {
//         console.error("Error setting local description:", err);
//       });;
//       socket.emit("offerCall-video", {
//         to: id,
//         signalData: offer,
//         from: socket.id,
//         name: user.name,
//       });
//     })
//       .catch((error) => {
//         console.error("Error creating offer:", error);
//         handleCallCut();
//       });

//     let candidatesQueue = [];
//     socket.on("candidate-from-receiver-video", (data) => {
//       if (peer && peer.remoteDescription && peer.signalingState !== 'closed') {
//         peer.addIceCandidate(new RTCIceCandidate(data.candidate));
//       } else {
//         candidatesQueue.push(data.candidate);
//       }
//     });

//     socket.on("answerCall", (signal) => {
//       if (peer && peer.signalingState !== "closed")
//         peer.setRemoteDescription(new RTCSessionDescription(signal)).then(() => {
//           candidatesQueue.forEach(c => peer.addIceCandidate(c));
//           candidatesQueue = [];
//         });;
//       setCallAccepted(true);
//       setIsConnecting(false);
//       setvideoCallDuration(0);
//     });


//     socket.once("cut-call-video", ({ from }) => {
//       if (peer) {
//         peer.close();
//         userVideo.current = null;
//         connectionRefVideo.current = null;
//       }
//       handleCallCutHelper();
//     });
//     socket.once("userOffline", () => {
//       handleCallCutHelper();
//       toast({
//         title: "Failed",
//         description: "User is offline...",
//         status: "error",
//         duration: 2000,
//         isClosable: true,
//         position: "bottom-center",
//       });
//     })
//   };

//   const answerCall = () => {
//     if (!callerSignal || !remoteUserSocketIdVideo.current) return;
//     const peer = createPeerConnection(false, remoteUserSocketIdVideo.current);
//     if (!peer) return;

//     peer.setRemoteDescription(new RTCSessionDescription(callerSignal))
//       .then(() => peer.createAnswer())
//       .then((answer) => {
//         peer.setLocalDescription(answer);
//         socket.emit("answerCall", { signal: answer, to: remoteUserSocketIdVideo.current, from: socket.id });
//         setCallAccepted(true);
//       })
//       .catch((error) => console.error("Error answering call:", error));

//     socket.on("candidate-from-caller-video", ({ candidate }) => {
//       if (peer && candidate && peer.signalingState !== 'closed')
//         peer.addIceCandidate(new RTCIceCandidate(candidate));
//     });
//     socket.once("cut-call-video", ({ from }) => {
//       if (peer) {
//         peer.close();
//         userVideo.current = null;
//         connectionRefVideo.current = null;
//       }
//       handleCallCutHelper();
//     });
//     setCallAccepted(true);
//     setvideoCallDuration(0);
//   };

//   useEffect(() => {
//     const initIceServers = async () => {
//       const turnCreds = await getTurnCredentials();
//       setIceServers([
//         { urls: ["stun:stun.l.google.com:19302"] },
//         ...turnCreds
//       ]);
//     };
//     initIceServers();
//   }, []);

//   useEffect(() => {
//     if (videoStream && connectionRefVideo.current) {
//       const peer = connectionRefVideo.current;
//       peer.getSenders().forEach(sender => peer.removeTrack(sender));
//       videoStream.getTracks().forEach(track => peer.addTrack(track, videoStream));
//     }
//   }, [videoStream]);

//   useEffect(() => {
//     if (!isOpen) return;
//     initMediaStream();
//     return () => cleanupPeerConnection();
//   }, [isOpen]);

//   return (
//     <Modal isOpen={isOpen}
//       onClose={() => {
//         handleCallCut();
//         onClose();
//       }}
//       size="6xl">
//       <ModalOverlay />
//       <ModalContent>
//         <Box textAlign={'center'}>
//           {callAccepted && (
//             <Text fontSize="xl" textColor={'green.400'} fontWeight="bold" mt={2}>
//               {formatDuration(videoCallDuration)}
//             </Text>
//           )}
//         </Box>
//         <Box className="flex flex-col sm:flex-row items-start justify-center" p={4} width={'100%'}>
//           <Box className="w-[95%] sm:w-[49%] flex flex-col items-center justify-center">
//             <Text textAlign='center' fontSize="lg" fontWeight="bold">
//               You
//             </Text>
//             <video ref={myVideo} autoPlay muted style={{ width: "100%", maxHeight: '40vh' }} />
//           </Box>
//           <Box className="w-[95%] sm:w-[49%] flex flex-col items-center justify-center">
//             <Text textAlign='center' fontSize="lg" fontWeight="bold">
//               {otherDataRefVideo.current?.name || selectedUser?.name}
//             </Text>
//             <video ref={userVideo} autoPlay style={{ width: "100%", maxHeight: '40vh' }} />
//           </Box>

//         </Box>
//         <Box textAlign="center" p={4}>
//           {
//             isConnecting ? (
//               <Spinner size="lg" />
//             ) : callAccepted ? (
//               <>
//                 <Button
//                   bg={'transparent'}
//                   borderRadius="full"
//                   _hover={{ bg: "white", cursor: 'default' }}
//                 >
//                   <img
//                     src={endCallIcon}
//                     alt="End Call"
//                     onClick={handleCallCut}
//                     style={{ width: '48px', height: '48px', cursor: 'pointer' }}
//                   />
//                 </Button>
//                 <Button
//                   bg={'transparent'}
//                   ml={2}
//                   borderRadius="full"
//                   _hover={{ bg: "white", cursor: 'default' }}
//                 >
//                   {isMicOn ? (
//                     <BsMicMute onClick={toggleMute} size="35" cursor={'pointer'} color="red" />
//                   ) : (
//                     <BsMic onClick={toggleMute} size="35" cursor={'pointer'} color="green" />
//                   )}
//                 </Button>
//                 <Button
//                   bg={'transparent'}
//                   ml={2}
//                   borderRadius="full"
//                   _hover={{ bg: "white", cursor: 'default' }}
//                 >
//                   {isVideoOn ? (
//                     <BiVideoOff onClick={toggleVideo} size="35" cursor={'pointer'} color="red" />
//                   ) : (
//                     <BiVideo onClick={toggleVideo} size="35" cursor={'pointer'} color="green" />
//                   )}
//                 </Button>
//               </>
//             ) : callerSignal ? (
//               <Box mt={2} className="flex flex-col sm:flex-row justify-center items-center gap-3">
//                 <Button
//                   colorScheme="green"
//                   onClick={answerCall}
//                   w="32"
//                   boxShadow="sm"
//                   isDisabled={!iceServers}
//                 >
//                   Answer
//                 </Button>
//                 <Button
//                   colorScheme="red"
//                   onClick={handleCallCut}
//                   w="32"
//                   boxShadow="sm"
//                 >
//                   Decline
//                 </Button>
//               </Box>
//             ) : (
//               <Button colorScheme="blue" onClick={() => callUser(selectedUser?._id)}>
//                 Call User
//               </Button>
//             )}
//         </Box>
//       </ModalContent>
//     </Modal>
//   );
// };
// export default VideoCallModal;




import { Modal, ModalOverlay, ModalContent, Box, Button, Spinner, Text, useToast } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { ChatState } from "../context/chatProvider";
import { BsMicMute, BsMic } from "react-icons/bs";
import { BiVideo, BiVideoOff } from "react-icons/bi";
import endCallIcon from "../assets/endCallIcon.png";
import { SocketState } from "../context/socketProvider";
import axios from "axios";

const VideoCallModal = ({ isOpen, onClose, selectedUser, }) => {
  const {
    socket, mySocketId, setCallActive,
    callerSignal, setCallerSignal, callAccepted, setCallAccepted, videoStream, setVideoStream, otherDataRefVideo, connectionRefVideo, remoteUserSocketIdVideo,
    videoCallDuration, setvideoCallDuration, videoIntervalRef } = SocketState();
  const { user } = ChatState();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [iceServers, setIceServers] = useState([]);
  const myVideo = useRef();
  const userVideo = useRef();
  const toast = useToast();


  const getTurnCredentials = async () => {
    // try {
    //   const response = await axios.get(
    //     `${import.meta.env.VITE_APP_BACKEND_URL}/api/turn/credentials`);
    //   return response.data;
    // } catch (error) {
    //   console.error("Failed to fetch TURN credentials:", error);
      // Fallback to public STUN/TURN servers if custom credentials fail
      return [
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        {
          urls: 'turn:turn.bistri.com:80',
          username: 'homeo',
          credential: 'homeo'
        }
      ];
    // }
  };

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return [
      hrs.toString().padStart(2, '0'),
      mins.toString().padStart(2, '0'),
      secs.toString().padStart(2, '0')
    ].join(':');
  };

  const initMediaStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { noiseSuppression: true, echoCancellation: true },
        video: { width: 1280, height: 720 }
      });
      setVideoStream(stream);
      myVideo.current.srcObject = stream;
    } catch (error) {
      console.error("Media access error:", error);
      handleCallCut();
    }
  };


  const handleCallCut = () => {
    socket.emit("cut-call-video", { from: socket.id, to: remoteUserSocketIdVideo.current });
    handleCallCutHelper();
  }

  const handleCallCutHelper = () => {
    if (connectionRefVideo.current) {
      connectionRefVideo.current.close();
      connectionRefVideo.current = null;
    }
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
    setCallAccepted(false);
    setCallerSignal(null);
    setCallActive(false);
    setIsConnecting(false);
    setvideoCallDuration(0);
    clearInterval(videoIntervalRef.current);
  }

  const toggleMute = () => {
    if (videoStream) {
      const audioTrack = videoStream.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setIsMicOn(!audioTrack.enabled);
    }
  };

  const toggleVideo = () => {
      if (videoStream) {
        const videoTrack = videoStream.getVideoTracks()[0];
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOn(!videoTrack.enabled);
      }
    };

  const createPeerConnection = (isCaller, targetId) => {
    if (!iceServers.length) {
      console.error("ICE servers not initialized");
      return null;
    }

    const peer = new RTCPeerConnection({
      iceServers,
      iceCandidatePoolSize: 10,
      iceTransportPolicy: 'all',
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require'
     });
    connectionRefVideo.current = peer;

    videoStream?.getTracks().forEach(track => peer.addTrack(track, videoStream));

    peer.onicecandidate = ({ candidate }) => {
      if (candidate) {
        socket.emit(isCaller ? "candidate-from-caller-video" : "candidate-from-receiver-video", {
          to: targetId,
          candidate,
          from: socket.id
        });
      }
    };

    peer.ontrack = (event) => {
      if (event.streams.length > 0) {
        userVideo.current.srcObject = event.streams[0];
      }
    };

    peer.oniceconnectionstatechange = () => {
      if (peer.iceConnectionState === 'failed' || peer.iceConnectionState === 'disconnected') {
        handleCallCut();
      }
    };

    return peer;
  };

  const cleanupPeerConnection = () => {
    if (connectionRefVideo.current) {
      connectionRefVideo.current.close();
      connectionRefVideo.current = null;
    }
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
  };

  const callUser = async (id) => {
    if (!videoStream) {
      await initMediaStream();
    }
    setIsConnecting(true);
    const peer = createPeerConnection(true, id);
    if (!peer) return;

    peer.createOffer().then((offer) => {
      peer.setLocalDescription(offer).catch(err => {
        console.error("Error setting local description:", err);
      });;
      socket.emit("offerCall-video", {
        to: id,
        signalData: offer,
        from: socket.id,
        name: user.name,
      });
    })
      .catch((error) => {
        console.error("Error creating offer:", error);
        handleCallCut();
      });

    let candidatesQueue = [];
    socket.on("candidate-from-receiver-video", (data) => {
      if (peer && peer.remoteDescription && peer.signalingState !== 'closed') {
        peer.addIceCandidate(new RTCIceCandidate(data.candidate));
      } else {
        candidatesQueue.push(data.candidate);
      }
    });

    socket.on("answerCall", (signal) => {
      if (peer && peer.signalingState !== "closed")
        peer.setRemoteDescription(new RTCSessionDescription(signal)).then(() => {
          candidatesQueue.forEach(c => peer.addIceCandidate(c));
          candidatesQueue = [];
        });;
      setCallAccepted(true);
      setIsConnecting(false);
      setvideoCallDuration(0);
    });


    socket.once("cut-call-video", ({ from }) => {
      if (peer) {
        peer.close();
        userVideo.current = null;
        connectionRefVideo.current = null;
      }
      handleCallCutHelper();
    });
    socket.once("userOffline", () => {
      handleCallCutHelper();
      toast({
        title: "Failed",
        description: "User is offline...",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom-center",
      });
    })
  };

  const answerCall = () => {
    if (!callerSignal || !remoteUserSocketIdVideo.current) return;
    const peer = createPeerConnection(false, remoteUserSocketIdVideo.current);
    if (!peer) return;

    peer.setRemoteDescription(new RTCSessionDescription(callerSignal))
      .then(() => peer.createAnswer())
      .then((answer) => {
        peer.setLocalDescription(answer);
        socket.emit("answerCall", { signal: answer, to: remoteUserSocketIdVideo.current, from: socket.id });
        setCallAccepted(true);
      })
      .catch((error) => console.error("Error answering call:", error));

    socket.on("candidate-from-caller-video", ({ candidate }) => {
      if (peer && candidate && peer.signalingState !== 'closed')
        peer.addIceCandidate(new RTCIceCandidate(candidate));
    });
    socket.once("cut-call-video", ({ from }) => {
      if (peer) {
        peer.close();
        userVideo.current = null;
        connectionRefVideo.current = null;
      }
      handleCallCutHelper();
    });
    setCallAccepted(true);
    setvideoCallDuration(0);
  };

  useEffect(() => {
    const initIceServers = async () => {
      const turnCreds = await getTurnCredentials();
      setIceServers([
        { urls: ["stun:stun.l.google.com:19302"] },
        ...turnCreds
      ]);
    };
    initIceServers();
  }, []);

  useEffect(() => {
    if (videoStream && connectionRefVideo.current) {
      const peer = connectionRefVideo.current;
      peer.getSenders().forEach(sender => peer.removeTrack(sender));
      videoStream.getTracks().forEach(track => peer.addTrack(track, videoStream));
    }
  }, [videoStream]);

  useEffect(() => {
    if (!isOpen) return;
    initMediaStream();
    return () => cleanupPeerConnection();
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen}
      onClose={() => {
        handleCallCut();
        onClose();
      }}
      size="6xl">
      <ModalOverlay />
      <ModalContent>
        <Box textAlign={'center'}>
          {callAccepted && (
            <Text fontSize="xl" textColor={'green.400'} fontWeight="bold" mt={2}>
              {formatDuration(videoCallDuration)}
            </Text>
          )}
        </Box>
        <Box className="flex flex-col sm:flex-row items-start justify-center" p={4} width={'100%'}>
          <Box className="w-[95%] sm:w-[49%] flex flex-col items-center justify-center">
            <Text textAlign='center' fontSize="lg" fontWeight="bold">
              You
            </Text>
            <video ref={myVideo} autoPlay muted style={{ width: "100%", maxHeight: '40vh' }} />
          </Box>
          <Box className="w-[95%] sm:w-[49%] flex flex-col items-center justify-center">
            <Text textAlign='center' fontSize="lg" fontWeight="bold">
              {otherDataRefVideo.current?.name || selectedUser?.name}
            </Text>
            <video ref={userVideo} autoPlay style={{ width: "100%", maxHeight: '40vh' }} />
          </Box>

        </Box>
        <Box textAlign="center" p={4}>
          {
            isConnecting ? (
              <Spinner size="lg" />
            ) : callAccepted ? (
              <>
                <Button
                  bg={'transparent'}
                  borderRadius="full"
                  _hover={{ bg: "white", cursor: 'default' }}
                >
                  <img
                    src={endCallIcon}
                    alt="End Call"
                    onClick={handleCallCut}
                    style={{ width: '48px', height: '48px', cursor: 'pointer' }}
                  />
                </Button>
                <Button
                  bg={'transparent'}
                  ml={2}
                  borderRadius="full"
                  _hover={{ bg: "white", cursor: 'default' }}
                >
                  {isMicOn ? (
                    <BsMicMute onClick={toggleMute} size="35" cursor={'pointer'} color="red" />
                  ) : (
                    <BsMic onClick={toggleMute} size="35" cursor={'pointer'} color="green" />
                  )}
                </Button>
                <Button
                  bg={'transparent'}
                  ml={2}
                  borderRadius="full"
                  _hover={{ bg: "white", cursor: 'default' }}
                >
                  {isVideoOn ? (
                    <BiVideoOff onClick={toggleVideo} size="35" cursor={'pointer'} color="red" />
                  ) : (
                    <BiVideo onClick={toggleVideo} size="35" cursor={'pointer'} color="green" />
                  )}
                </Button>
              </>
            ) : callerSignal ? (
              <Box mt={2} className="flex flex-col sm:flex-row justify-center items-center gap-3">
                <Button
                  colorScheme="green"
                  onClick={answerCall}
                  w="32"
                  boxShadow="sm"
                  isDisabled={!iceServers}
                >
                  Answer
                </Button>
                <Button
                  colorScheme="red"
                  onClick={handleCallCut}
                  w="32"
                  boxShadow="sm"
                >
                  Decline
                </Button>
              </Box>
            ) : (
              <Button colorScheme="blue" onClick={() => callUser(selectedUser?._id)}>
                Call User
              </Button>
            )}
        </Box>
      </ModalContent>
    </Modal>
  );
};

export default VideoCallModal;
