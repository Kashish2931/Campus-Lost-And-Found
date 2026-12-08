import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ItemForm from '../components/ItemForm';
import { InboxIcon, PackageIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { createItem } from '../services/itemService';

export default function PostItem() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramType = searchParams.get('type');
  const [type, setType] = useState(paramType === 'found' ? 'found' : 'lost');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isLost = type === 'lost';

  useEffect(() => {
    if (paramType === 'lost' || paramType === 'found') {
      setType(paramType);
    }
  }, [paramType]);

  useEffect(() => {
    document.title = isLost
      ? 'Post Lost Item — Campus Lost & Found'
      : 'Post Found Item — Campus Lost & Found';
  }, [isLost]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setSearchParams({ type: nextType }, { replace: true });
  };

  const handleSubmit = async (formValues) => {
    setSubmitting(true);
    setError('');

    try {
      await createItem({
        ...formValues,
        postedBy: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      });
      navigate(`/dashboard.html?posted=${formValues.type}`, { replace: true });
    } catch (err) {
      console.error('Failed to post item to backend:', err);
      setError(
        err.message || 'Unable to submit report to backend server. Please try again.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <section className="page-head">
          <div className="page-icon" id="formIcon">
            {isLost ? <PackageIcon /> : <InboxIcon />}
          </div>

          <h1 id="formTitle">{isLost ? 'Post a Lost Item' : 'Post a Found Item'}</h1>

          <p id="formSub">
            {isLost
              ? 'Tell the campus community what you lost, so people can help you find it.'
              : 'Report something you found, so it can be returned to its owner.'}
          </p>
        </section>

        <ItemForm
          type={type}
          onTypeChange={handleTypeChange}
          onSubmit={handleSubmit}
          submitting={submitting}
          error={error}
        />
      </main>

      <Footer />
    </div>
  );
}

