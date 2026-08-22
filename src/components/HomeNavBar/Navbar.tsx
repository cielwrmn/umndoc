import React from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
    return (
        <nav className="navbar navbar-expand-lg navbar-light" style={{ backgroundColor: '#FFEEAD' }}>
            <div className="container-fluid">

                {/* Logo and Brand Name */}
                <div className="me-auto mb-2 mb-lg-0">
                    <a className="navbar-brand heading2" href="#home">
                    <img 
                        src="/content/logo_umndoc.jpeg" 
                        alt="" width="30" height="30" 
                        className="d-inline-block align-text-top" 
                        style={{ borderRadius: '100%' }}
                    />
                    UMN DOCUMENTATION
                    </a>
                </div>
                
                {/* Mobile Hamburger Button */}
                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarNav"
                    aria-controls="navbarNav"
                    aria-expanded="false"
                    aria-label="Toggle navigation">
                    <span className="navbar-toggler-icon"></span>
                </button>

                {/* Navigation Links */}
                <div className="collapse navbar-collapse navbar-content" id="navbarNav">
                    <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
                        <li className="nav-item">
                        <a className="nav-link active" aria-current="page" href="#about">About Us</a>
                        </li>
                        <li className="nav-item">
                        <a className="nav-link" href="#portofolio">Our Portfolio</a>
                        </li>
                        <li className="nav-item">
                        <a className="nav-link" href="#contact">Contact Us</a>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;