import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';

import MainNavbar from '../../components/HomeNavBar/Navbar';
import Footer from '../../components/Footer/Footer';

const signUp = () => {
    return (
        <>
            <MainNavbar />
            <div id="title" className="loginTitle">
                <h1 className="titleText">Welcome, UBee!</h1>
            </div>
            <div id="login-form">
                <div className="login-contents row">
                    <div className="login-container col-md-6 box-container">
                        <h2 className="heading1 loginHeading">Crew Login</h2>
                        <form action="/login" method="POST">
                            <label for="username">Username: </label>
                            <input type="text" id="username" name="username" required><br><br>
                            <label for="password">Password: </label>
                            <input type="password" id="password" name="password" required><br><br>
                            <button type="submit" class="loginButton">Login</button>
                        </form>
                    </div>

                    <div class="box-container regis-container col-md-6">
                        <h2 class="heading1 loginHeading regisHeading">New Crew Member?</h2>
                        <button class="loginButton">
                            <a href="https://forms.gle/TUVA744wSvxEpy9Q7">Register Here</a>
                        </button>
                    </div>
                    
                </div>
            </div>
        </>
    )
}