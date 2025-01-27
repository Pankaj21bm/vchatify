import { Button, useToast } from "@chakra-ui/react";
import { faMicrophone } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useState, useEffect, useCallback } from 'react';

const SpeechToText = ({ onSpeechResult, isListening, setIsListening }) => {

  const [error, setError] = useState('');
  const toast=useToast();
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    try {

      recognition.continuous = true; 
      recognition.interimResults = true; 

      recognition.onresult = (event) => {
        const currentTranscript = Array.from(event.results)
          .map(result => result[0].transcript)
          .join('');
        onSpeechResult(currentTranscript)
      };

      recognition.onerror = (event) => {
        setError(event.error);
        setIsListening(false);
        recognition.stop();
        toast({
          title: "Error Occurred",
          description: "Failed to catch the Voice",
          status: "error",
          duration: 2000,
          isClosable: true,
          position: "bottom-left",
        });
      };

      if (isListening) {
        recognition.start();
      } else {
        recognition.stop();
      }
    } catch (error) {
      console.log("this is the error: ",error)
      toast({
        title: "Error Occurred",
        description: "Failed to catch the Voice",
        status: "error",
        duration: 2000,
        isClosable: true,
        position: "bottom-left",
      });
    }
    return () => {
      recognition.stop(); 
    };
  }, [isListening])


  const toggleListening = () => {
    setIsListening(prev => !prev);
  };


  return (
    <div>
      <Button
        bg={isListening ? "transparent":"#075e54"} 
        onClick={toggleListening}
        borderRadius={"50%"}
        border={isListening ? "0.5px solid red" : ""}
        p={0}
        ml={1}
        className={`${isListening ? "animate-custompulse" : ""}`}
        _hover={{ bg: "#5bb869" }}    
      >
        <FontAwesomeIcon
          icon={faMicrophone}
          style={{             
            color: `${isListening ? "#ff0000":"#fff"} `,
          }}
          className={`${isListening ? "animate-custompulsezoom" : ""}`} 
        />
      </Button>
    </div>
  );
};

export default SpeechToText;