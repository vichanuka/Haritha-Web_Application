import React from "react";
import "./Header.css";
const Header = () => {
  return (
    <div className="header">
      <div className="header-contents">
        <h2>
          Green Your World<br></br>Your Favorite Plants Delivered!
        </h2>
        <p>
          Discover a wide variety of beautiful, healthy plants to brighten up your home or garden.
          From lush indoor greenery to vibrant outdoor blooms, find your perfect plant and have it
          delivered right to your doorstep. Bring nature closer—order your favorite plants today!
        </p>
        <button>View Menu</button>
      </div>
    </div>
  );
};

export default Header;
