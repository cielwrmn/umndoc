import './Footer.scss';

import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
    return (
        <section id="footer">
            <div className="container-fluid footerWrap">
                <p className="footerText text-center">© 2026 UMN Documentation. All Rights Reserved.</p>
            </div>
    </section>
    )
}

export default Footer;