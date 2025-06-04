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
  const [message, setMessage] = useState(null);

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
      {/* Message Area */}
      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
        {(error || message) && (
          <div className="mt-4">
            {error && <div className="text-red-600">{error}</div>}
            {message && <div className="text-green-600">{message}</div>}
          </div>
        )}
      </div>
      {selectedCourse && selectedPeriod && (
        <div className="mt-6 flex gap-4">
          {/* Ανέβασμα βαθμών */}
          <form
            action={`http://localhost:8080/api/grading_service/grades/upload`}
            method="POST"
            encType="multipart/form-data"
            onSubmit={e => {
              e.preventDefault();
              const formData = new FormData(e.target);
              formData.append('course_code', selectedCourseObj.code || selectedCourseObj.name);
              formData.append('period', selectedPeriod);
              fetch(`http://localhost:8080/api/grading_service/grades/upload`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + token },
                body: formData
              })
                .then(res => res.json())
                .then(data => setMessage(data.message || 'Grades uploaded!'))
                .catch(() => setError('Upload failed'));
            }}
          >
            <input type="file" name="file" accept=".xlsx" required />
            <button type="submit" className="btn-primary text-button ml-2">Upload Grades (xlsx)</button>
          </form>
          {/* Στατιστικά */}
          <button
            className="btn-primary text-button"
            onClick={async () => {
              const res = await fetch(
                `http://localhost:8080/api/grading_service/grades/stats/${selectedCourseObj.code || selectedCourseObj.name}?period=${selectedPeriod}`,
                { headers: { 'Authorization': 'Bearer ' + token } }
              );
              if (res.ok) {
                const stats = await res.json();
                alert(`Mean: ${stats.mean}, Median: ${stats.median}, Min: ${stats.min}, Max: ${stats.max}`);
              } else {
                alert('No statistics found');
              }
            }}
          >
            Show Statistics
          </button>
          {/* Review Requests */}
          <button
            className="btn-secondary text-button"
            onClick={() => {
              // π.χ. navigate(`/teacherreviews?course=${selectedCourseObj.code || selectedCourseObj.name}&period=${selectedPeriod}`)
            }}
          >
            Review Requests
          </button>
        </div>
      )}
    </div>
  );
}
