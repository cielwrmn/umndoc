import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';

import MainNavbar from '../../components/HomeNavBar/Navbar';
import Footer from '../../components/Footer/Footer';

import './SignUp.scss';


const SignUp = () => {
    const navigate = useNavigate();

    const redirectToLogin = () => {
        navigate('/login', { replace: true })
    }
    return (
        <>
        <div className='signUpPage'>
            <MainNavbar />
            <div id="title" className="loginTitle">
                <h1 className="titleText">Welcome, UBee!</h1>
            </div>
            <div id="login-form">
                <Row className="login-contents">
                    <Col md={6} className="regis-container box-container">
                        <h2 className="heading1 loginHeading">Crew Login</h2>
                        <br />
                        <p>Access Crew Login Page Below!</p>
                        <br />
                        <button className="loginButton" onClick={redirectToLogin}>
                            Click Here
                        </button>
                        
                    </Col>

                    <Col md={6} className="box-container regis-container">
                        <h2 className="heading1 loginHeading regisHeading">New Crew Member?</h2>
                        <button className="loginButton">
                            <a href="https://forms.gle/TUVA744wSvxEpy9Q7">Register Here</a>
                        </button>
                    </Col>
                        
                </Row>
            </div>
            <Footer />
        </div>
        </>
    );
};

export default SignUp;