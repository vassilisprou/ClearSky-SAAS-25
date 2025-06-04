import React, { useState } from 'react';
import Header from '../components/Header_Student';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function CourseStatistics() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState('');

  // Φέρε τα courses του φοιτητή όταν φορτώνει η σελίδα
  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('http://localhost:8080/api/grading_service/student/courses', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(res => res.json())
      .then(data => setCourses(data))
      .catch(() => setCourses([]));
  }, []);

  const handleCourseChange = (e) => {
    setSelectedCourse(e.target.value);
    setStats(null);
    setMessage('');
  };

  const handleShowStatistics = async () => {
    if (!selectedCourse) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`http://localhost:8080/api/grading_service/grades/stats/${selectedCourse}`, {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        setMessage('');
      } else {
        setStats(null);
        setMessage('No statistics found for this course.');
      }
    } catch {
      setStats(null);
      setMessage('Error fetching statistics.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />
      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">Course Statistics</div>
        </div>
        <div className="mt-4">
          <label className="text-secondary">Select Course:</label>
          <select
            value={selectedCourse}
            onChange={handleCourseChange}
            className="box-form w-full"
          >
            <option value="">Select a Course</option>
            {courses.map((course, idx) => (
              <option key={idx} value={course}>{course}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn-primary text-button mt-6"
          onClick={handleShowStatistics}
          disabled={!selectedCourse}
        >
          Show Statistics
        </button>
        {message && <div className="text-red-600 mt-4">{message}</div>}
        {stats && (
          <div className="mt-6">
            <div className="text-secondary">Mean: {stats.mean}</div>
            <div className="text-secondary">Median: {stats.median}</div>
            <div className="text-secondary">Min: {stats.min}</div>
            <div className="text-secondary">Max: {stats.max}</div>
            {/* Μπορείς να προσθέσεις και άλλα στατιστικά */}
          </div>
        )}
      </div>
    </div>
  );
}
