import React from "react";
import { useNavigate } from "react-router-dom"; // import navigation hook
import Navbar from "../navigation_bar/nav_bar"; 
import "./home.css";

function Home() {
  const navigate = useNavigate(); // initialize navigation

  // function to handle button click
  const goToReport = () => {
    navigate("/report"); // this path should match your Route in App.js / index.js
  };

  return (
    <div className="home-container">
      {/* Navigation always at the top */}
      <Navbar />

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-text">
          <span className="tagline">CSIRS</span>
          <h1>
            Contribute to the <br />
            Safety of the Campus.
          </h1>
          <p>
            Join us in making our campus a safer, better place for everyone.
          </p>
          {/* Button that redirects to report page */}
          <button className="cta-btn" onClick={goToReport}>
            Submit a Report
          </button>
        </div>

        <div className="hero-image">
          <img src="/images/image.png" alt="Campus" />
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>© {new Date().getFullYear()} CSIRS. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default Home;
