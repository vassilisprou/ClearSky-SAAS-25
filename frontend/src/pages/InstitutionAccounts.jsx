import React, { useState } from 'react';
import Header from '../components/Header_Institution';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function InstitutionUserManagement() {
  const [formData, setFormData] = useState({
    userType: '',      // <-- new field for user type
    fullName: '',
    email: '',
    role: '',
    password: '',
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Create user for institution:', formData);
    setFormData({ userType: '', fullName: '', email: '', role: '', password: '' });
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-lg mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">Create New User Account</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* New User Type dropdown */}
          <div>
            <label className="text-secondary" htmlFor="userType">Type</label>
            <div><select
              id="userType"
              name="userType"
              value={formData.userType}
              onChange={handleChange}
              required
              className="box-form"
            >
              <option value="">Select User Type</option>
              <option value="institution_manager">Institution representative</option>
              <option value="teacher">Teacher</option>
              <option value="student">Student</option>
            </select></div>
          </div>

          <div>
            <label className="text-secondary" htmlFor="fullName">Name</label>
            <div><input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              required
              className="box-form"
              placeholder="User full name"
            /></div>
          </div>

          

         

          <div>
            <label className="text-secondary" htmlFor="password">Password</label>
            <div><input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              className="box-form"
              placeholder="Enter password"
            /></div>
          </div>

          <div>
            <label className="text-secondary" htmlFor="email">Email</label>
            <div><input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="box-form"
              placeholder="user@example.com"
            /></div>
          </div>


          <div>
            <label className="text-secondary" htmlFor="id">ID</label>
            <div><input
              type="text"
              id="id"
              name="id"
              value={formData.email}
              onChange={handleChange}
              required
              className="box-form"
              placeholder="user@example.com"
            /></div>
          </div>

          <button type="submit" className="btn-primary text-button">
            Create User
          </button>

          <button type="submit" className="btn-primary text-button">
            Change Password
          </button>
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
