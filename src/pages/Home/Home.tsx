import React, { useState, useEffect } from 'react';
import { Container, Row, Col } from 'react-bootstrap';

import MainNavbar from '../../components/HomeNavBar/Navbar';
import Footer from '../../components/Footer/Footer';
import { useNavigate } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css';
import './Home.scss';

// importing photos from assets folder
import videoIcon from '../../assets/icons/1-video.png';
import photoIcon from '../../assets/icons/2-photo.png';
import broadcastIcon from '../../assets/icons/3-broadcast.png';
import editIcon from '../../assets/icons/4-edit.png';
import igIcon from '../../assets/icons/5-ig.png';
import lineIcon from '../../assets/icons/6-line.png';
import wisuda from '../../assets/porto/wisudaxxx.png';
import sts from '../../assets/porto/sts2025.jpg';
import simulGempa from '../../assets/porto/simulgempa.jpg';
import ufest from '../../assets/porto/ufest.jpg';
import nikon from '../../assets/porto/nikon_im3.jpeg';
import pekantara from '../../assets/porto/pekantara.jpeg';

const Home = () => {
  // state to hold the typing text (Title)
  const [typewriterText, setTypewriterText] = useState('');
  const fullText = "UMN Documentation...";

  // useEffect to handle alert for mobile device usage
  useEffect(() => {
        // check if screen width is less than 768 px
        const isMobile = window.innerWidth <= 768;
        if (isMobile){
            alert("This Website isn't compatible for viewing from mobile devices yet. Please switch to your desktop device instead.");
            
        }
    }, []);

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

  // rerouting
  const navigate = useNavigate();

  const handleGoToLogin = () => {
    navigate('/signup', { replace: true })
  }

  return (
  <>
    <MainNavbar />

    {/* Hero Section */}
    <section id="home" className="container-md homeBackground">
        <div className="title">
            <h2 id="homeTxt" className="heading2 homeText" >{typewriterText}</h2>
            <h1 className="titleText fadeIn">#BUKANDOKUMBIASA</h1>
        </div>
    </section>

    {/* About Section */}
    <section id="about" className="container-md">
        <div className="aboutHeading">
            <h1 className="heading1">WHO ARE WE?</h1>
        </div>
        <div className="aboutText">
            <p>UMN Documentation (UMN DOC) adalah organisasi multimedia dan broadcasting di bawah naungan Lab Broadcast UMN yang berperan penting dalam dokumentasi dan siaran langsung berbagai acara kampus. Dengan rekam jejak di acara besar seperti Wisuda UMN, Sidang Terbuka Senat: Kuliah Perdana, PEKANTARA, simulasi kebencanaan, konser-konser sampai beberapa seminar dan talkshow, UMN DOC menjadi saksi visual dari setiap momen penting di UMN.</p>
        </div>
    </section>

    {/* Skills Section */}
    <section id="skills" className="container-md">
      <h1 className="heading1 skillsHeading">OUR SKILLS</h1>
      <Row className="skillsRow">
        <Col lg={3} md={6} className="skillCard">
          <img 
            src={videoIcon} 
            alt="Videography Icon" 
            className="icon skillImage1"
          />
          <h3 className="skillTitle">Videography</h3>
          <p className="skillDescription hidden">
            Merekam momen melalui video berkualitas untuk kebutuhan dokumentasi dan publikasi.
          </p>
        </Col>
        <Col lg={3} md={6} className="skillCard">
          <img 
            src={photoIcon} 
            alt="Photography Icon" 
            className="icon skillImage2"
          />
          <h3 className="skillTitle">Photography</h3>
          <p className="skillDescription hidden">
            Mendokumentasikan momen melalui foto berkualitas untuk kebutuhan dokumentasi dan publikasi.
          </p>
        </Col>
        <Col lg={3} md={6} className="skillCard">
          <img 
            src={broadcastIcon} 
            alt="Broadcast Icon" 
            className="icon skillImage1"
          />
          <h3 className="skillTitle">Broadcast</h3>
          <p className="skillDescription hidden">
            Mengelola proses broadcasting serta memastikan kelancaran teknis dan kualitas siaran.
          </p>
        </Col>
        <Col lg={3} md={6} className="skillCard">
          <img 
            src={editIcon}
            alt="Editing Icon" 
            className="icon skillImage2"
          />
          <h3 className="skillTitle">Editing</h3>
          <p className="skillDescription hidden">
            Mengolah foto dan video menjadi konten yang berkualitas dan siap dipublikasikan.
          </p>
        </Col>
      </Row>
    </section>

    {/* Portfolio Section */}
    <section id="portofolio">
      <h1 className="heading1 portofolioHeading">OUR RECENT WORKS</h1>

      <Container fluid className="portoWrapper">
        <div className="tab-wrap">
          <input type="radio" id="tab1" name="tabGroup1" className="tab" defaultChecked />
          <label htmlFor="tab1">Wisuda XXX</label>

          <input type="radio" id="tab2" name="tabGroup1" className="tab" />
          <label htmlFor="tab2">STS 2025</label>

          <input type="radio" id="tab3" name="tabGroup1" className="tab" />
          <label htmlFor="tab3">Simul Gempa</label>

          <input type="radio" id="tab4" name="tabGroup1" className="tab" />
          <label htmlFor="tab4">UFEST 2025</label>

          <input type="radio" id="tab5" name="tabGroup1" className="tab" />
          <label htmlFor="tab5">NIKON Seminar</label>

          <input type="radio" id="tab6" name="tabGroup1" className="tab" />
          <label htmlFor="tab6">Acara UMN</label>

          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={wisuda} 
                alt="Wisuda XXX" 
                className="portofolioImage" 
              />
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">Wisuda XXX</h2>
              <p className="tab__text">
                UMN DOC berhasil mendokumentasikan momen bersejarah Wisuda XXX dengan kualitas video dan foto yang luar biasa, memberikan kenangan tak terlupakan bagi para wisudawan.
              </p>
            </Col>
          </div>
              
          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={sts} 
                alt="STS 2025" 
                className="portofolioImage stsImage" 
                />
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">Sidang Terbuka Senat 2025</h2>
              <p className="tab__text">
                STS (Sidang Terbuka Senat) merupakan salah satu acara seremonial penting di Universitas Multimedia Nusantara yang menandai penyambutan dan pengukuhan mahasiswa baru...
              </p>
            </Col>
          </div>
          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={simulGempa} 
                alt="Simulasi Gempa" 
                className="portofolioImage"
              />
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">Video Simulasi Gempa</h2>
              <p className="tab__text">
                Simulasi Gempa merupakan kegiatan rutin Universitas Multimedia Nusantara yang bertujuan meningkatkan kesiapsiagaan seluruh civitas akademika dalam menghadapi situasi darurat. Pada kegiatan ini, UMNDoc bertugas mendokumentasikan seluruh rangkaian simulasi melalui foto dan video sebagai kebutuhan dokumentasi institusi serta publikasi. Dokumentasi dilakukan untuk memastikan setiap tahapan simulasi terdokumentasi secara lengkap dan profesional.
                        
              </p>
            </Col>
          </div>

          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={ufest} 
                alt="UFEST 2025" 
                className="portofolioImage" 
              />
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">UFEST 2025</h2>
              <p className="tab__text">
                Konser UMN Festival (UFEST) merupakan salah satu acara hiburan terbesar di Universitas Multimedia Nusantara yang menghadirkan penampilan musisi dan berbagai pertunjukan untuk mahasiswa maupun masyarakat umum. Acara ini melibatkan produksi berskala besar dengan koordinasi berbagai divisi agar seluruh rangkaian acara berjalan lancar. UMNDoc berperan dalam mengelola dokumentasi foto dan video, broadcasting, serta operasional teknis untuk mendukung kebutuhan publikasi dan memastikan setiap momen konser terdokumentasi secara profesional.

              </p>
            </Col>
          </div>

          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={nikon} 
                alt="Seminar IM3 x Nikon 2025" 
                className="portofolioImage"
              />
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">Seminar IM3 x Nikon</h2>
              <p className="tab__text">
                Seminar Photography IM3 x Nikon 2025 merupakan seminar fotografi hasil kolaborasi IM3 dan Nikon yang diselenggarakan di Universitas Multimedia Nusantara and UMNDoc. Kegiatan ini menghadirkan sesi berbagi materi, workshop, serta praktik langsung mengenai teknik fotografi dari fotografer profesional Nikon. UMNDoc berperan dalam mendokumentasikan seluruh rangkaian acara melalui foto dan video untuk kebutuhan dokumentasi serta publikasi.

              </p>
            </Col>
          </div>

          <div className="tab__content">
            <Col md={6} className="tab__thumbnail">
              <img 
                src={pekantara} 
                alt="Pekantara 2025" 
                className="portofolioImage"
              />
              
            </Col>
            <Col md={6} className="tab__content__text">
              <h2 className="heading2">Acara UMN</h2>
              <p className="tab__text">
                Berbagai Acara Universitas Multimedia Nusantara juga didukung oleh UMNDoc dalam kebutuhan dokumentasi, mulai dari Pekantara, Student Mobility, Career Building, Entrepreneur Week, hingga RIS Expo. Selain acara berskala besar, UMNDoc turut mendokumentasikan berbagai kegiatan akademik, institusional, dan kemahasiswaan melalui foto dan video untuk mendukung kebutuhan dokumentasi serta publikasi universitas.

              </p>
            </Col>
          </div>

        </div>
      </Container>
    </section>

    {/* Callback Section */}
    <section id="callback" className="callbackBackground">
        <Container className="callbackWrap">
            <h1 className="heading1 ctaHeading">INTERESTED?</h1>
            <Row className="ctaRow">
                <Col md={6} className="partner ctaContent">
                    <h3 className="heading3">Work with Us</h3>
                    <a href="/partnership" className="ctaButton">PARTNERSHIP</a>
                </Col>
                <Col md={6} className="crew ctaContent">
                    <h3 className="heading3">Join Us</h3>
                    <a onClick={handleGoToLogin} className="ctaButton">CREW MEMBER</a>
                </Col>
            </Row>
        </Container>
    </section>
    
    {/* Contact Section */}
    <section id="contact">
      <Container fluid className="contactPage">
        <h1 className="heading1 contactHeading">CONTACT US</h1>
        <Row className="contactContent justify-content-center">
          <Col xs="auto" className="contactIcon">
            <a href="https://www.instagram.com/umndocumentation" className="igIcon contactLogo">
              <img
                src={igIcon}
                alt="Instagram Icon" />
            </a>
          </Col>
          <Col xs="auto" className="contactIcon">
            <a href="https://line.me/ti/p/%40278uroum" className="lineIcon contactLogo">
              <img
                src={lineIcon}
                alt="Line Icon" />
            </a>
          </Col>
        </Row>
      </Container>
    </section>
    
    <Footer />
  </>
  );
};

export default Home;