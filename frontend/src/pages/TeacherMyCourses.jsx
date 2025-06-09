import React, { useEffect, useState } from 'react';
import Header from '../components/Header_Teacher';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

export default function TeacherMyCourses() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedCourseObj, setSelectedCourseObj] = useState(null);
  const [periodDates, setPeriodDates] = useState([]);
  const [stats, setStats] = useState(null);
  const token = localStorage.getItem('token');
  const [message] = useState('');
  const [error] = useState('');

  // Fetch courses
  useEffect(() => {
    fetch('http://localhost:8080/api/institution_service/instructor/courses', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => setCourses(Array.isArray(data) ? data : []))
      .catch(() => setCourses([]));
  }, [token]);

  // Update selectedCourseObj
  useEffect(() => {
    setSelectedCourseObj(courses.find(c => c.code === selectedCourse) || null);
  }, [selectedCourse, courses]);

  // Fetch initial/final dates per period for selected course
  useEffect(() => {
    if (!selectedCourseObj) {
      setPeriodDates([]);
      return;
    }
    const periods = selectedCourseObj.periods || ['Χειμερινό', 'Εαρινό'];
    Promise.all(periods.map(async (period) => {
      let initialDate = '';
      let finalDate = '';
      try {
        const resInit = await fetch(
          `http://localhost:8080/api/grading_service/grades/initial/${selectedCourseObj.code}`,
          { headers: { 'Authorization': 'Bearer ' + token } }
        );
        if (resInit.ok) {
          const data = await resInit.json();
          initialDate = data.created_at || '';
        }
      } catch {
        // ignore
      }
      try {
        const resFinal = await fetch(
          `http://localhost:8080/api/grading_service/grades/final/${selectedCourseObj.code}`,
          { headers: { 'Authorization': 'Bearer ' + token } }
        );
        if (resFinal.ok) {
          const data = await resFinal.json();
          finalDate = data.created_at || '';
        }
      } catch {
        // ignore
      }
      return { period, initialDate, finalDate };
    })).then(setPeriodDates);
  }, [selectedCourseObj, token]);

  // Fetch stats when selectedCourse changes
  useEffect(() => {
    if (!selectedCourseObj) {
      setStats(null);
      return;
    }
    fetch(
      `http://localhost:8080/api/grading_service/grades/stats/${selectedCourseObj.code}`,
      { headers: { 'Authorization': 'Bearer ' + token } }
    )
      .then(res => res.ok ? res.json() : null)
      .then(data => setStats(data?.overall_stats || null))
      .catch(() => setStats(null));
  }, [selectedCourseObj, token]);

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />
      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">My Courses Statistics</div>
        </div>
        <div className="mb-4">
          <label className="text-secondary">Course</label>
          <select
            value={selectedCourse}
            onChange={e => setSelectedCourse(e.target.value)}
            className="box-form w-full"
          >
            <option value="">Select a Course</option>
            {courses.map((course, idx) => (
              <option key={idx} value={course.code}>
                {course.title} ({course.code})
              </option>
            ))}
          </select>
        </div>
        {selectedCourseObj && (
          <table className="w-full mt-4 text-left border-collapse">
            <thead>
              <tr className="text-secondary border-b border-gray-400">
                <th className="p-2">Exam Period</th>
                <th className="p-2">Initial Grades Submission</th>
                <th className="p-2">Final Grades Submission</th>
              </tr>
            </thead>
            <tbody>
              {periodDates.map(({ period, initialDate, finalDate }, idx) => (
                <tr key={idx} className="text-secondary">
                  <td className="p-2">{period}</td>
                  <td className="p-2">{initialDate ? new Date(initialDate).toLocaleString() : '—'}</td>
                  <td className="p-2">{finalDate ? new Date(finalDate).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {/* Εμφάνιση διαγράμματος στατιστικών */}
      {selectedCourseObj && stats && (
        <div className="box-default max-w-4xl mx-auto mt-6">
          <div className="box-header">
            <div className="text-primary">Statistics Diagram</div>
          </div>
          <div className="mt-4">
            <div className="text-primary mb-2">
              Grade Distribution {stats.avg !== undefined && stats.avg !== null && (
                <span className="ml-4 text-secondary">(Average: {stats.avg.toFixed(2)})</span>
              )}
            </div>
            {stats.distribution && Object.keys(stats.distribution).length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={Object.entries(stats.distribution).map(([grade, count]) => ({ grade, count }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="grade" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-secondary mt-4">No distribution data available.</div>
            )}
          </div>
        </div>
      )}
      {/* Message Area */}
      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
        <div className="mt-4">
          {error && <div className="text-red-600">{error}</div>}
          {message && <div className="text-green-600">{message}</div>}
        </div>
      </div>
      {/* Ανέβασμα βαθμών μπορεί να μείνει αν το χρειάζεσαι */}
    </div>
  );
}
