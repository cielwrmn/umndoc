import './Home.scss';
import React, { useState, useEffect } from 'React';
import { Link } from 'react-router-dom';

const Home = () => {
  // 1. State to hold the typing text (Title)
  const [typewriterText, setTypewriterText] = useState('');
  const fullText = "UMN Documentation...";

  // useEffect to handle the typing effect
  useEffect(() => {
    let i = 0;
    const speed = 50;
    let timeoutId: NodeJS.Timeout;

    const typeWriter = () => {
      if (i < fullText.length){
        // use functional state update to append characters safely
        setTypewriterText((prev) => prev + fullText.charAt(i));
        i++;
        timeoutId = setTimeout(typeWriter, speed);
      }
    };

    typeWriter();

    // cleanup function to prevent memory leaks
    return () => clearTimeout(timeoutId);
  }, []);

  
};

export default Home;