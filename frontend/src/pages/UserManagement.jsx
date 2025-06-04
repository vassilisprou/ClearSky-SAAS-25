import React from 'react';
import Header from '../components/Header_Student'; // ή Header_Teacher ή κοινό Header
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function UserManagement() {
  // Εδώ βάζεις το UI για αλλαγή password ή άλλες λειτουργίες
  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />
      <div className="box-default max-w-lg mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">User Management</div>
        </div>
        <div className="mt-4">
          {/* Περιεχόμενο user management */}
          Change your password or user info here.
        </div>
      </div>
    </div>
  );
}