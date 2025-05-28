import React, { useState } from 'react';
import Header from '../components/Header_Login';
import '../components/textStyles.css';
import '../components/boxStyles.css';
import '../components/buttonStyles.css';


export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: Add your login logic here, call backend API etc.
    console.log('Login attempt:', { email, password });
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />
      <div className="box-default">
        <div className="box-header">
            <div className="text-primary">Please enter your credentials</div>
        </div>


        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <div> 
                <label htmlFor="email" className="text-secondary">
                    Email
                </label>
            </div>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="box-form"
              placeholder="example@mail.com"
            />
          </div>
          <div>
            <div>
                <label htmlFor="password" className="text-secondary">
                Password
                </label>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="box-form"
              placeholder="••••••••"
            />
          </div>
          <div>
            <button
                type="submit"
                className="btn-primary text-button "
            >
                Login
             </button>
             <label className="text-secondary">or </label>
            <button
                type="submit"
                className="btn-primary text-button "
            >
                Login with Google
            </button>
            </div>
        </form>
      </div>
      <div className="box-default">
        <div className="box-header">
            <div className="text-primary">Message Area</div>
        </div>
      </div>

    </div>
  );
}
