import './Navbar.scss';

import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar, Nav, Container } from 'react-bootstrap';

import logo from '../../assets/logo_umndoc.jpeg';

import 'bootstrap/dist/css/bootstrap.min.css';

const MainNavbar = () => {
    return (
        <Navbar expand="lg" variant="light" style={{ backgroundColor: '#FFEEAD' }}>
            <Container fluid>
                
                {/* Logo and Brand Name */}
                <Navbar.Brand href="../pages/Home/#home" className="heading2 me-auto">
                    <img 
                        src= {logo} 
                        alt="" width="30" height="30" 
                        className="d-inline-block align-text-top navbarLogo" 
                        style={{ borderRadius: '100%' }}
                    />
                    UMN DOCUMENTATION
                </Navbar.Brand>
                
                {/* Mobile Hamburger Button */}
                <Navbar.Toggle aria-controls="basic-navbar-nav" />

                {/* Navigation Links */}
                <Navbar.Collapse id="basic-navbar-nav">
                    <Nav className="ms-auto">
                        <Nav.Item>
                            <Nav.Link href="#about">About Us</Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                            <Nav.Link href="#portofolio">Our Portfolio</Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                            <Nav.Link href="#contact">Contact Us</Nav.Link>
                        </Nav.Item>
                    </Nav>
                </Navbar.Collapse>
                
            </Container>
        </Navbar>
    );
};

export default MainNavbar;