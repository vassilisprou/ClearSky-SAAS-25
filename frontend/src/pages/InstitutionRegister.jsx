import React, { useState } from 'react';
import Header from '../components/Header_Institution';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function InstitutionForm() {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    contact_email: '',
  });
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('token');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const response = await fetch('http://localhost:8080/api/institution_service/institutions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage('Institution registered successfully!');
        setFormData({ name: '', address: '', contact_email: '' }); // Καθαρίζει τα πεδία
        setTimeout(() => setMessage(''), 2500); // Εξαφανίζει το μήνυμα μετά από λίγο
      } else {
        setMessage(data.message || 'Registration failed');
        setTimeout(() => setMessage(''), 2500);
      }
    } catch (err) {
      setMessage('Error: ' + err.message);
      setTimeout(() => setMessage(''), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Institution Register</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="text-secondary" htmlFor="name">Institution Name</label>
            <div>
              <input
                type="text"
                name="name"
                id="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="box-form"
                placeholder="Name"
              />
            </div>
          </div>

          <div>
            <label className="text-secondary" htmlFor="address">Address</label>
            <div>
              <input
                type="text"
                name="address"
                id="address"
                value={formData.address}
                onChange={handleChange}
                required
                className="box-form"
                placeholder="Address"
              />
            </div>
          </div>

          <div>
            <label className="text-secondary" htmlFor="contact_email">Email</label>
            <div>
              <input
                type="email"
                name="contact_email"
                id="contact_email"
                value={formData.contact_email}
                onChange={handleChange}
                required
                className="box-form"
                placeholder="example@ntua.gr"
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn-primary text-button">
              Submit
            </button>
          </div>
        </form>
      </div>
      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
        <div className="p-4">{message}</div>
      </div>
    </div>
  );
}
