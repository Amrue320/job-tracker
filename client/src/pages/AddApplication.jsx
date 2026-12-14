import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import ApplicationForm from '../components/ApplicationForm';

export default function AddApplication() {
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    await api.createApplication(values);
    navigate('/');
  };

  return (
    <div className="container page narrow">
      <h1>Add application</h1>
      <ApplicationForm onSubmit={handleSubmit} submitLabel="Save application" onCancel={() => navigate('/')} />
    </div>
  );
}
