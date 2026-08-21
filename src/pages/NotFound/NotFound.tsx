import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import './NotFound.scss';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="not-found">
      <div className="not-found-content">
        <div className="error-code">
          404
        </div>
        
        <div className="error-message">
          <h1 className="error-title">Page Not Found</h1>
          <p className="error-description">
            Oops! The page you're looking for doesn't exist or has been moved.
          </p>
        </div>

        <div className="error-actions">
          <Button
            onClick={() => navigate(-1)}
            variant="secondary"
            size="lg"
          >
            Go Back
          </Button>
          
          <Button
            onClick={() => navigate('/dashboard')}
            variant="primary"
            size="lg"
          >
            Go to Dashboard
          </Button>
        </div>

        <div className="error-tips">
          <h3 className="tips-title">You might want to:</h3>
          <ul className="tips-list">
            <li>Check the URL for typos</li>
            <li>Go back to the previous page</li>
            <li>Return to the dashboard</li>
            <li>Contact support if the problem persists</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default NotFound;