// Images bundled with the storefront. Plant photos are not here: they are
// served by the API from /images (uploaded in the admin panel or seeded).
import logo from "./logo.png";
import cross_icon from "./cross_icon.png";
import parcel_icon from "./parcel_icon.png";
import facebook_icon from "./facebook_icon.png";
import twitter_icon from "./twitter_icon.png";
import linkedin_icon from "./linkedin_icon.png";
import menu_1 from "./menu_1.png";
import menu_2 from "./menu_2.png";
import menu_3 from "./menu_3.png";
import menu_4 from "./menu_4.png";
import menu_5 from "./menu_5.png";
import menu_6 from "./menu_6.png";
import menu_7 from "./menu_7.png";
import menu_8 from "./menu_8.png";

export const assets = {
  logo,
  cross_icon,
  parcel_icon,
  facebook_icon,
  twitter_icon,
  linkedin_icon,
};

/** Photo for each category, by category name */
export const menu_list = [
  { menu_name: "Fruit Plants(Local)", menu_image: menu_1 },
  { menu_name: "Vegetable Plants(Local)", menu_image: menu_2 },
  { menu_name: "Herb Plants(Local)", menu_image: menu_3 },
  { menu_name: "Flowering Plants", menu_image: menu_4 },
  { menu_name: "Ornamental Plants", menu_image: menu_5 },
  { menu_name: "Seedlings and Seeds", menu_image: menu_6 },
  { menu_name: "Medicinal Plants", menu_image: menu_7 },
  { menu_name: "Aquatic Plants", menu_image: menu_8 },
];
