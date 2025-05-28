import React, { useState } from 'react';
import Header from '../components/Header_Teacher';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

import { NavLink } from 'react-router-dom';

// All course data
const allCourseOptions = {
  'Math 101': {
    periods: ['June 2024', 'September 2024'],
    initial: '2024-06-01',
    final: '2025-02-15'
  },
  'Physics 102': {
    periods: ['January 2024', 'June 2024'],
    initial: '2024-01-10',
    final: '2024-07-20'
  },
  'Chemistry 103': {
    periods: ['March 2024', 'July 2024'],
    initial: '2024-03-05',
    final: '2024-08-30'
  }
};

// Simulated teacher's assigned courses
const teacherCourses = ['Math 101', 'Physics 102']; // Example: fetched from backend or context

export default function CourseStatistics() {
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');

  const handleCourseChange = (e) => {
    setSelectedCourse(e.target.value);
    setSelectedPeriod('');
  };

  const filteredCourseOptions = Object.fromEntries(
    Object.entries(allCourseOptions).filter(([course]) =>
      teacherCourses.includes(course)
    )
  );

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">My Courses Statistics</div>
        </div>

        <table className="w-full mt-4 text-left border-collapse">
          <thead>
            <tr className="text-secondary border-b border-gray-400">
              <th className="p-2">Course Name</th>
              <th className="p-2">Exam Period</th>
              <th className="p-2">Initial Grades Submission</th>
              <th className="p-2">Final Grades Submission</th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-secondary">
              <td className="p-2">
                <select
                  value={selectedCourse}
                  onChange={handleCourseChange}
                  className="box-form w-full"
                >
                  <option value="">Select a Course</option>
                  {Object.keys(filteredCourseOptions).map((course, idx) => (
                    <option key={idx} value={course}>{course}</option>
                  ))}
                </select>
              </td>

              <td className="p-2">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  disabled={!selectedCourse}
                  className="box-form w-full"
                >
                  <option value="">Select Period</option>
                  {selectedCourse &&
                    filteredCourseOptions[selectedCourse].periods.map((period, idx) => (
                      <option key={idx} value={period}>{period}</option>
                    ))}
                </select>
              </td>

              <td className="p-2">
                {selectedCourse ? filteredCourseOptions[selectedCourse].initial : '—'}
              </td>

              <td className="p-2">
                {selectedCourse ? filteredCourseOptions[selectedCourse].final : '—'}
              </td>
            </tr>
          </tbody>
        </table>

        <button type="submit" className="btn-primary text-button mt-6">
          Show Statistics
        </button>
        
      </div>
    <div>
      <button className="btn-secondary text-button">
        <NavLink 
            to="http://localhost:5173/teacherstatistics" 
            className={({ isActive }) => "nav-button text-heading-md" + (isActive ? " active" : "")}
          >
            Statistics
          </NavLink>
          </button>
    </div>
    <div className="box-default">
        <div className="box-header">
            <div className="text-primary">Message Area</div>
        </div>
      </div>
    </div>
  );
}
