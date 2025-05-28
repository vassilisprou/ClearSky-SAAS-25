import React, { useState } from 'react';
import Header from '../components/Header_Institution';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

const courseOptions = {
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

export default function CourseStatistics() {
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');

  const handleCourseChange = (e) => {
    setSelectedCourse(e.target.value);
    setSelectedPeriod('');
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">Available Course Statistics</div>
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
                  {Object.keys(courseOptions).map((course, idx) => (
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
                    courseOptions[selectedCourse].periods.map((period, idx) => (
                      <option key={idx} value={period}>{period}</option>
                    ))}
                </select>
              </td>

              <td className="p-2">
                {selectedCourse ? courseOptions[selectedCourse].initial : '—'}
              </td>

              <td className="p-2">
                {selectedCourse ? courseOptions[selectedCourse].final : '—'}
              </td>
            </tr>
          </tbody>
        </table>
        <button type="submit" className="btn-primary text-button">
            Show Statistics
          </button>
      </div>
    </div>
  );
}
