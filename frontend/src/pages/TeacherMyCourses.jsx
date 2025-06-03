import React, { useEffect, useState } from 'react';
import Header from '../components/Header_Teacher';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';
import { NavLink } from 'react-router-dom';

// Helper to decode JWT and get instructor id
function getUserIdFromToken(token) {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id || payload.userId || localStorage.getItem('user_id');
  } catch {
    return localStorage.getItem('user_id');
  }
}

export default function TeacherMyCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [error, setError] = useState(null);

  const token = localStorage.getItem('token');
  const instructorId = getUserIdFromToken(token);

  // Fetch instructor's courses on mount
  useEffect(() => {
    if (!token || !instructorId) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('http://localhost:8080/api/institution_service/instructor/courses', {
      method: 'GET',
      headers: {
        Authorization: 'Bearer ' + token
      }
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Failed to fetch courses');
        }
        return res.json();
      })
      .then((data) => {
        setCourses(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((err) => {
        setCourses([]);
        setError(err.message || 'Failed to fetch courses');
      })
      .finally(() => setLoading(false));
  }, [token, instructorId]);

  // Find selected course object
  const selectedCourseObj = courses.find((c) => c.name === selectedCourse);

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">My Courses Statistics</div>
        </div>

        {loading ? (
          <div className="p-4">Loading...</div>
        ) : error ? (
          <div className="p-4 text-red-600">{error}</div>
        ) : (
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
                    onChange={(e) => {
                      setSelectedCourse(e.target.value);
                      setSelectedPeriod('');
                    }}
                    className="box-form w-full"
                  >
                    <option value="">Select a Course</option>
                    {courses.map((course, idx) => (
                      <option key={idx} value={course.name}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-2">
                  <select
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value)}
                    disabled={!selectedCourseObj}
                    className="box-form w-full"
                  >
                    <option value="">Select Period</option>
                    {selectedCourseObj &&
                      (selectedCourseObj.periods || []).map((period, idx) => (
                        <option key={idx} value={period}>
                          {period}
                        </option>
                      ))}
                  </select>
                </td>
                <td className="p-2">
                  {selectedCourseObj ? selectedCourseObj.initial : '—'}
                </td>
                <td className="p-2">
                  {selectedCourseObj ? selectedCourseObj.final : '—'}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        <button type="submit" className="btn-primary text-button mt-6" disabled={!selectedCourse || !selectedPeriod}>
          Show Statistics
        </button>
      </div>
      <div>
        <button className="btn-secondary text-button">
          <NavLink
            to="/teacherstatistics"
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
