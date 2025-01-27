import {
  Modal,
  ModalOverlay,
  ModalContent,
  Box,
  Button,
  Text,
  Avatar,
  Spinner,
  color,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { ChatState } from "../context/chatProvider";
import { SocketState } from "../context/socketProvider";
import { BsMic, BsMicMute } from "react-icons/bs";
import endCallIcon from "../assets/endCallIcon.png"

const AudioCallModal = ({ isOpen, onClose, selectedUser, }) => {
  const { user } = ChatState();
  const { socket, mySocketId, voiceCallActive, setVoiceCallActive, audioCallerSignal,
    setAudioCallerSignal, audioCallAccepted, setAudioCallAccepted, remoteUserSocketIdAudio,
    connectionRefVoice, voiceStream, setVoiceStream, otherDataRefVoice, voiceCallDuration,
    setVoiceCallDuration, voiceIntervalRef } = SocketState();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const localAudioRef = useRef(); // Renamed for clarity
  const remoteAudioRef = useRef();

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
      .getUserMedia({ video: false, audio: true })
      .then((currentStream) => {
        setVoiceStream(currentStream);
        if (localAudioRef.current) {
          localAudioRef.current.srcObject = currentStream;
          localAudioRef.current.muted = true;
        }
      })
      .catch((error) =>
        console.error("Error accessing media devices:", error)
      );
  }, [isOpen, audioCallerSignal, setAudioCallerSignal, socket]);

  useEffect(() => {
    if (!isOpen) {
      cleanupPeerConnection();
    }
    return () => cleanupPeerConnection();
  }, [isOpen]);

  const cleanupPeerConnection = () => {
    if (connectionRefVoice.current) {
      connectionRefVoice.current.close();
      connectionRefVoice.current = null;
    }
    if (voiceStream) {
      voiceStream.getTracks().forEach((track) => track.stop());
      setVoiceStream(null);
    }
  };

  const callUser = (id) => {
    setIsConnecting(true);
    const peer = new RTCPeerConnection(iceServers);
    connectionRefVoice.current = peer;
    
    peer.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    voiceStream?.getTracks().forEach((track) => peer.addTrack(track, voiceStream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("send-candidate-from-caller-voice", {
          to: id,
          candidate: event.candidate,
          from: socket.id,
        });
      }
    };

    peer.createOffer()
      .then((offer) => {
        peer.setLocalDescription(offer);
        socket.emit("offerCall-voice", {
          to: id,
          signalData: offer,
          from: socket.id,
          name: user.name,
          photo: user.photo,
        });
      })
      .catch((error) => console.error("Error creating offer:", error));

    socket.on("receive-candidate-from-receiver-voice", ({ from, candidate }) => {
      if (from)
        remoteUserSocketIdAudio.current = from;
      if (peer && candidate && peer.signalingState !== 'closed')
        peer.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socket.on("answerCall-voice", (signal) => {
      if (peer && peer.signalingState !== "closed")
        peer.setRemoteDescription(new RTCSessionDescription(signal));
      setAudioCallAccepted(true);
      setVoiceCallDuration(0);
      setIsConnecting(false);
    });

    socket.on("cut-call-voice", () => handleCallCutHelper());
  };

  const answerCall = () => {
    if (!audioCallerSignal) return;
    const peer = new RTCPeerConnection(iceServers);
    connectionRefVoice.current = peer;

    peer.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    voiceStream?.getTracks().forEach((track) => peer.addTrack(track, voiceStream));

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("send-candidate-from-receiver-voice", {
          to: remoteUserSocketIdAudio.current,
          candidate: event.candidate,
          from: socket.id,
        });
      }
    };

    peer.setRemoteDescription(new RTCSessionDescription(audioCallerSignal))
      .then(() => peer.createAnswer())
      .then((answer) => {
        peer.setLocalDescription(answer);
        socket.emit("answerCall-voice", {
          signal: answer,
          to: remoteUserSocketIdAudio.current,
          from: socket.id
        });
        setAudioCallAccepted(true);
      })
      .catch((error) => console.error("Error answering call:", error));

    socket.on("receive-candidate-from-caller-voice", ({ from, candidate }) => {
      if (from)
        remoteUserSocketIdAudio.current = from;
      if (peer && candidate && peer.signalingState !== 'closed')
        peer.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socket.on("cut-call-voice", () => handleCallCutHelper());
    setAudioCallAccepted(true);
    setVoiceCallDuration(0);
  };

  const handleCallCut = () => {
    socket.emit("cut-call-voice", {
      from: socket.id,
      to: remoteUserSocketIdAudio.current,
    });
    handleCallCutHelper();
    onClose();
  };

  const handleCallCutHelper = () => {
    if (connectionRefVoice.current) {
      connectionRefVoice.current.close();
      connectionRefVoice.current = null;
    }
    if (voiceStream) {
      voiceStream.getTracks().forEach((track) => track.stop());
      setVoiceStream(null);
    }
    setAudioCallAccepted(false);
    setAudioCallerSignal(null);
    setVoiceCallActive(false);
    setIsConnecting(false);
    onClose();
    setVoiceCallDuration(0);
    clearInterval(voiceIntervalRef.current);
  };

  const toggleMute = () => {
    if (voiceStream) {
      const audioTrack = voiceStream.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        handleCallCut();
        onClose();
      }}
      size="md"
    >
      <ModalOverlay />
      <ModalContent>
        <audio ref={localAudioRef} autoPlay muted />
        <audio ref={remoteAudioRef} autoPlay />  
        <Box textAlign="center" p={6} borderRadius="lg" bg="gray.100" boxShadow="lg">
          {isConnecting ? (
            <>
              <Avatar size="xl" src={selectedUser?.photo} name={selectedUser?.name} />
              <Box mt={3}>
                <Spinner size="lg" />
              </Box>
            </>
          ) : audioCallAccepted ? (
            <>
              <Avatar size="xl" src={otherDataRefVoice.current?.photo || selectedUser?.photo} name={otherDataRefVoice.current?.name} />
              <Text fontSize="lg" fontWeight="bold">
                {formatDuration(voiceCallDuration)}
              </Text>
              <Text fontSize="md" color="gray.600">
                {otherDataRefVoice.current?.name || selectedUser?.name}
              </Text>

              <Box mt={4}>
                <Button
                  color="transparent"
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
                  _hover={{ bg: "transparent" }}
                >
                  {isMuted ? (
                    <BsMicMute onClick={toggleMute} size="40" color="red" />
                  ) : (
                    <BsMic onClick={toggleMute} size="40" color="green" />
                  )}
                </Button>
              </Box>
            </>
          ) : audioCallerSignal ? (
            <>
              <Avatar size="xl" src={otherDataRefVoice.current?.photo} name={otherDataRefVoice.current?.name} />
              <Text fontSize="xl" mt={3} fontWeight="bold">
                {otherDataRefVoice.current?.name} is calling...
              </Text>
              <Box mt={4} className="flex flex-col sm:flex-row justify-center items-center gap-3">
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
            </>
          ) : (
            <>
              <Avatar size="xl" src={selectedUser?.photo} name={selectedUser?.name} />
              <Box mt={3}>
                <Button
                  colorScheme="blue"
                  onClick={() => callUser(selectedUser?._id)}
                  boxShadow="sm"
                >
                  Call {selectedUser?.name}
                </Button>
              </Box>
            </>
          )}
        </Box>

      </ModalContent>
    </Modal>
  );
};

export default AudioCallModal;
