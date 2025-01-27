import { Modal, ModalOverlay, ModalContent, Box, Button, Spinner, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { ChatState } from "../context/chatProvider";
import { BsMicMute, BsMic } from "react-icons/bs";
import { BiVideo, BiVideoOff } from "react-icons/bi";
import endCallIcon from "../assets/endCallIcon.png";
import { SocketState } from "../context/socketProvider";

const VideoCallModal = ({ isOpen, onClose, selectedUser, }) => {
  const {
    socket, mySocketId, setCallActive,
    callerSignal, setCallerSignal, callAccepted, setCallAccepted, videoStream, setVideoStream, otherDataRefVideo, connectionRefVideo, remoteUserSocketIdVideo,
    videoCallDuration, setvideoCallDuration, videoIntervalRef } = SocketState();
  const { user } = ChatState();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const myVideo = useRef();
  const userVideo = useRef();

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

  const iceServers = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
    ]
  };

  useEffect(() => {
    if (!isOpen) return;

    navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true
        },
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } })
      .then((currentStream) => {
        setVideoStream(currentStream);
        myVideo.current.srcObject = currentStream;
      })
      .catch((error) => console.error("Error accessing media devices:", error));

    const handleIncomingCall = ({ from, signal, ...other }) => {
      otherDataRefVideo.current = other
      remoteUserSocketIdVideo.current = from;
      setCallerSignal(signal);
    };

    socket.on("offerCall-video", handleIncomingCall);

    return () => {
      socket.off("offerCall-video", handleIncomingCall);
    };
  }, [isOpen, callerSignal, setCallerSignal, socket]);

  useEffect(() => {
    if (!isOpen) {
      cleanupPeerConnection();
    }
    return () => cleanupPeerConnection();
  }, [isOpen]);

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

  const callUser = (id) => {
    setIsConnecting(true);
    const peer = new RTCPeerConnection(iceServers);
    connectionRefVideo.current = peer;

    peer.ontrack = (event) => {
      userVideo.current.srcObject = event.streams[0];
      userVideo.current.play().catch(error => {
        console.log("Auto-play prevented:", error);
      });
    };

    videoStream?.getTracks().forEach((track) => peer.addTrack(track, videoStream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("send-candidate-from-caller-video", { to: id, candidate: event.candidate, from: socket.id });
      }
    };


    peer.createOffer()
      .then((offer) => {
        peer.setLocalDescription(offer);
        socket.emit("offerCall-video", {
          to: id,
          signalData: offer,
          from: socket.id,
          name: user.name,
        });
      })
      .catch((error) => console.error("Error creating offer:", error));

    socket.on("receive-candidate-from-receiver-video", ({ from, candidate }) => {
      if (from)
        remoteUserSocketIdVideo.current = from;
      if (peer && candidate && peer.signalingState !== 'closed')
        peer.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socket.on("answerCall", (signal) => {
      if (peer && peer.signalingState !== "closed")
        peer.setRemoteDescription(new RTCSessionDescription(signal));
      setCallAccepted(true);
      setIsConnecting(false);
      setvideoCallDuration(0);
    });

    socket.on("cut-call-video", ({ from }) => {
      if (peer) {
        peer.close();
        userVideo.current = null;
        connectionRefVideo.current = null;
      }
      handleCallCutHelper();
    });

    const iceTimeout = setTimeout(() => {
      if (peer.iceGatheringState !== 'complete') {
        console.error("ICE gathering timeout");
        handleCallCut();
      }
    }, 10000);

    peer.onicegatheringstatechange = () => {
      if (peer.iceGatheringState === 'complete') {
        clearTimeout(iceTimeout);
      }
    };

    // Add in both callUser and answerCall:
    peer.onconnectionstatechange = () => {
      console.log('Connection state:', peer.connectionState);
      if (peer.connectionState === 'failed') {
        handleCallCut();
      }
    };
  };

  const answerCall = () => {
    if (!callerSignal) return;
    const peer = new RTCPeerConnection(iceServers);
    connectionRefVideo.current = peer;

    peer.ontrack = (event) => {
      userVideo.current.srcObject = event.streams[0];
    };

    videoStream?.getTracks().forEach((track) => peer.addTrack(track, videoStream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("send-candidate-from-receiver-video", { to: remoteUserSocketIdVideo.current, candidate: event.candidate, from: socket.id });
      }
    };

    peer.setRemoteDescription(new RTCSessionDescription(callerSignal))
      .then(() => peer.createAnswer())
      .then((answer) => {
        peer.setLocalDescription(answer);
        socket.emit("answerCall", { signal: answer, to: remoteUserSocketIdVideo.current, from: socket.id });
        setCallAccepted(true);
      })
      .catch((error) => console.error("Error answering call:", error));

    socket.on("receive-candidate-from-caller-video", ({ from, candidate }) => {
      if (from)
        remoteUserSocketIdVideo.current = from;
      if (peer && candidate && peer.signalingState !== 'closed')
        peer.addIceCandidate(new RTCIceCandidate(candidate));
    });
    socket.on("cut-call-video", ({ from }) => {
      if (peer) {
        peer.close();
        userVideo.current = null;
        connectionRefVideo.current = null;
      }
      handleCallCutHelper();
    });
    setCallAccepted(true);
    setvideoCallDuration(0);
    const iceTimeout = setTimeout(() => {
      if (peer.iceGatheringState !== 'complete') {
        console.error("ICE gathering timeout");
        handleCallCut();
      }
    }, 10000);

    peer.onicegatheringstatechange = () => {
      if (peer.iceGatheringState === 'complete') {
        clearTimeout(iceTimeout);
      }
    };

    // Add in both callUser and answerCall:
    peer.onconnectionstatechange = () => {
      console.log('Connection state:', peer.connectionState);
      if (peer.connectionState === 'failed') {
        handleCallCut();
      }
    };
  };

  const handleCallCut = () => {
    socket.emit("cut-call-video", { from: socket.id, to: remoteUserSocketIdVideo.current });
    handleCallCutHelper();
  }

  const handleCallCutHelper = () => {
    if (userVideo.current) {
      userVideo.current.pause();
      userVideo.current.srcObject = null;
    }
    if (myVideo.current) {
      myVideo.current.pause();
      myVideo.current.srcObject = null;
    }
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


  return (
    <Modal isOpen={isOpen}
      onClose={() => {
        handleCallCut();
        onClose();
      }}
      size="6xl">
      <ModalOverlay />
      <ModalContent>
        <Box className="flex flex-col sm:flex-row items-start justify-center" p={4} width={'100%'}>
          <Box className="w-[95%] sm:w-[49%] flex flex-col items-center justify-center">
            <Text textAlign='center' fontSize="lg" fontWeight="bold">
              You
            </Text>
            <video ref={myVideo} autoPlay muted style={{ width: "100%", maxHeight: '40vh' }} />
            {callAccepted && (
              <Text fontSize="xl" fontWeight="bold" mt={2}>
                {formatDuration(videoCallDuration)}
              </Text>
            )}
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
