import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import ApplicationForm from '../components/ApplicationForm';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    api.getApplication(id)
      .then((data) => setApplication(data.application))
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (values) => {
    await api.updateApplication(id, values);
    navigate('/');
  };

  return (
    <div className="container page narrow">
      <h1>Edit application</h1>
      {loading ? (
        <Spinner label="Loading application..." />
      ) : error ? (
        <>
          <ErrorMessage error={error} />
          <Link to="/" className="btn btn-ghost">Back to dashboard</Link>
        </>
      ) : (
        <ApplicationForm
          initialValues={{
            company: application.company,
            role: application.role,
            status: application.status,
            appliedDate: application.appliedDate,
            notes: application.notes || '',
          }}
          onSubmit={handleSubmit}
          submitLabel="Update application"
          onCancel={() => navigate('/')}
        />
      )}
    </div>
  );
}
