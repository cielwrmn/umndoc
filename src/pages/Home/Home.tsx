import './Home.scss';
import React, { useState, useEffect } from 'React';
import Navbar from '../../components/HomeNavBar/Navbar';
import Footer from '../../components/Footer/Footer';
import { Link } from 'react-router-dom';

const Home = () => {
  // State to hold the typing text (Title)
  const [typewriterText, setTypewriterText] = useState('');
  const fullText = "UMN Documentation...";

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

  <Navbar />

  {/* Hero Section */}
  <section id="home" className="container-md homeBackground">
      <div className="title">
          <h2 id="homeTxt" className="heading2 homeText" ></h2>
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
    <div className="row skillsRow">
      <div className="col-lg-3 col-md-6 skillCard">
        <img 
          src="/content/icons/1-video.png" 
          alt="Videography Icon" 
          className="icon skillImage1"
        />
        <h3 className="skillTitle">Videography</h3>
        <p className="skillDescription hidden">
           Merekam momen melalui video berkualitas untuk kebutuhan dokumentasi dan publikasi.
        </p>
      </div>
      <div className="col-lg-3 col-md-6 skillCard">
        <img 
          src="/content/icons/2-photo.png" 
          alt="Photography Icon" 
          className="icon skillImage2"
        />
        <h3 className="skillTitle">Photography</h3>
        <p className="skillDescription hidden">
          Mendokumentasikan momen melalui foto berkualitas untuk kebutuhan dokumentasi dan publikasi.
        </p>
      </div>
      <div className="col-lg-3 col-md-6 skillCard">
        <img 
          src="/content/icons/3-broadcast.png" 
          alt="Broadcast Icon" 
          className="icon skillImage1"
        />
        <h3 className="skillTitle">Broadcast</h3>
        <p className="skillDescription hidden">
          Mengelola proses broadcasting serta memastikan kelancaran teknis dan kualitas siaran.
        </p>
      </div>
      <div className="col-lg-3 col-md-6 skillCard">
        <img 
          src="/content/icons/4-edit.png" 
          alt="Editing Icon" 
          className="icon skillImage2"
        />
        <h3 className="skillTitle">Editing</h3>
        <p className="skillDescription hidden">
          Mengolah foto dan video menjadi konten yang berkualitas dan siap dipublikasikan.
        </p>
      </div>
    </div>
  </section>

  {/* Portfolio Section */}
  <section id="portofolio">
    <h1 className="heading1 portofolioHeading">OUR RECENT WORKS</h1>

    <div className="container-fluid portoWrapper">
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
          <div className="tab__thumbnail col-md-6">
            <img 
              src="/content/porto/wisudaxxx.png" 
              alt="Wisuda XXX" 
              className="portofolioImage" 
            />
          </div>
          <div className="tab__content__text col-md-6">
            <h2 className="heading2">Wisuda XXX</h2>
            <p className="tab__text">
              UMN DOC berhasil mendokumentasikan momen bersejarah Wisuda XXX dengan kualitas video dan foto yang luar biasa, memberikan kenangan tak terlupakan bagi para wisudawan.
            </p>
          </div>
        </div>
            
        <div className="tab__content">
          <div className="tab__thumbnail col-6">
            <img 
              src="/content/porto/sts2025.jpg" 
              alt="STS 2025" 
              className="portofolioImage stsImage" 
              />
          </div>
          <div className="tab__content__text col-6">
            <h2 className="heading2">Sidang Terbuka Senat 2025</h2>
            <p className="tab__text">
              STS (Sidang Terbuka Senat) merupakan salah satu acara seremonial penting di Universitas Multimedia Nusantara yang menandai penyambutan dan pengukuhan mahasiswa baru...
            </p>
          </div>
        </div>
          
      </div>
    </div>
  </section>

  
  {/* Contact Section */}
  <><section id="contact">
    <div className="container-fluid contactPage">
      <h1 className="heading1 contactHeading">CONTACT US</h1>
      <div className="contactContent justify-content-center row">
        <div className="contactIcon col-auto">
          <a href="https://www.instagram.com/umndocumentation" className="igIcon contactLogo">
            <img
              src="/content/icons/5-ig.png"
              alt="Instagram Icon" />
          </a>
        </div>
        <div className="contactIcon col-auto">
          <a href="https://line.me/ti/p/%40278uroum" className="lineIcon contactLogo">
            <img
              src="/content/icons/6-line.png"
              alt="Line Icon" />
          </a>
        </div>
      </div>
    </div>
  </section>
  
  <Footer />
  </>
};

export default Home;