import React, { useState } from 'react';
import Header from '../components/Header_Teacher';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function InitialGrades() {
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({
    course: '',
    period: '',
    numGrades: '',
  });

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleConfirm = (e) => {
    e.preventDefault();
    console.log('Submitted grades:', file, formData);
    alert('Grades submitted successfully!');
  };

  const handleCancel = () => {
    setFile(null);
    setFormData({
      course: '',
      period: '',
      numGrades: '',
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      {/* Upload XLSX Box */}
      <div className="box-default max-w-2xl mx-auto mb-6">
        <div className="box-header">
          <div className="text-primary">Upload Initial Grades</div>
        </div>
        <div className="text-secondary text-center">
          <input
            type="file"
            accept=".xlsx"
            onChange={handleFileChange}
            className="box-form"
          />
          {file && <p className="mt-2 text-muted">Selected file: {file.name}</p>}
        </div>
        <div className="flex justify-center gap-6 pt-4">
        <button type="submit" className="btn-primary text-button">
            Submit Initial Grades 
          </button>
          </div>

      </div>

      {/* Parse File + Form Box */}
      <div className="box-default max-w-2xl mx-auto">
        <div className="box-header">
          <div className="text-primary">Parsed Grade Details</div>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4 mt-4">
          <div>
            <label htmlFor="course" className="text-secondary">Course</label>
            <div><select
              name="course"
              id="course"
              value={formData.course}
              onChange={handleInputChange}
              required
              className="box-form"
            >
              <option value="">Select Course</option>
              <option value="Math 101">Math 101</option>
              <option value="Physics 102">Physics 102</option>
              <option value="Chemistry 103">Chemistry 103</option>
            </select></div>
          </div>

          <div>
            <label htmlFor="period" className="text-secondary">Period</label>
            <div><select
              name="period"
              id="period"
              value={formData.period}
              onChange={handleInputChange}
              required
              className="box-form"
            >
              <option value="">Select Period</option>
              <option value="June 2024">June 2024</option>
              <option value="September 2024">September 2024</option>
              <option value="February 2025">February 2025</option>
            </select></div>
          </div>

          <div>
            <label htmlFor="numGrades" className="text-secondary">n. of grades</label>
            <div><input
              type="number"
              name="numGrades"
              id="numGrades"
              value={formData.numGrades}
              onChange={handleInputChange}
              required
              min="1"
              className="box-form"
              placeholder="e.g. 50"
            /></div>
          </div>

          <div className="flex justify-center gap-6 pt-4">
            <button type="submit" className="btn-primary text-button">CONFIRM</button>
            <button type="button" onClick={handleCancel} className="btn-primary text-button bg-red-500">CANCEL</button>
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
