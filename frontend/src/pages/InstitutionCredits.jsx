import React, { useState } from 'react';
import Header from '../components/Header_Institution';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function CreditsForm() {
  const [credits, setCredits] = useState('');
  const [method, setMethod] = useState('card');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');
  const institutionId = JSON.parse(atob(token.split('.')[1])).institution_id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await fetch('http://localhost:8080/api/credit_service/purchases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({
          credits_bought: Number(credits),
          method: method,
          institution_id: institutionId,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage('Credits purchase request submitted! Complete payment to activate credits.');
        setCredits('');
      } else {
        setError(data.message || 'Purchase failed');
      }
    } catch {
      setError('Network error');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-md mx-auto">
        <div className="box-header">
          <div className="text-primary">Buy Credits</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="text-secondary" htmlFor="credits">Number of credits</label>
            <input
              type="number"
              name="credits"
              id="credits"
              value={credits}
              onChange={e => setCredits(e.target.value)}
              required
              min={1}
              className="box-form"
              placeholder="e.g. 10"
            />
          </div>
          <div>
            <label className="text-secondary" htmlFor="method">Payment Method</label>
            <select
              name="method"
              id="method"
              value={method}
              onChange={e => setMethod(e.target.value)}
              className="box-form"
            >
              <option value="card">Card</option>
              <option value="bank">Bank Transfer</option>
            </select>
          </div>
          <button type="submit" className="btn-primary text-button">
            Purchase
          </button>
        </form>
        {(message || error) && (
          <div className="mt-4">
            {message && <div className="text-green-600">{message}</div>}
            {error && <div className="text-red-600">{error}</div>}
          </div>
        )}
      </div>
      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
      </div>
    </div>
  );
}
