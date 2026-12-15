import React from 'react'
import './Footer.css'
import { assets } from '../../assets/assets'
const Footer = () => {
  return (
    <div className='footer' id='footer'>
        <div className="footer-content">
            <div className="footer-content-left">
                <img src={assets.logo} alt="" />
                <p>© 2025 Haritha Eco Plants (Pvt) Ltd. All rights reserved. We are committed to promoting sustainable greenery through eco-friendly plant solutions. From home gardens to large-scale landscapes, we nurture nature with care and responsibility. Thank you for growing with us. 🌿</p>
                <div className="footer-social-icons">
                    <img src={assets.facebook_icon} alt="" />
                    <img src={assets.twitter_icon} alt="" />
                    <img src={assets.linkedin_icon} alt="" />
                </div>
            </div>
            <div className="footer-content-center">
                <h2>COMPANY</h2>
                <ul>
                    <li>Home</li>
                    <li>About us</li>
                    <li>Delivery</li>
                    <li>Privacy policy</li>
                </ul>

            </div>
            <div className="footer-content-right">
                <h2>GET IN TOUCH</h2>
                <ul>
                    <li>+123-456-7890</li>
                    <li>contact@haritha.com</li>
                    
                </ul>

            </div>
        </div>
        <hr/>
        <p className="footer-copyright">Copyright 2025 © Haritha.com All rights reserved.</p>

      
    </div>
  )
}

export default Footer
