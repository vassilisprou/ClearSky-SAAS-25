import React, { useState, useEffect } from 'react';
import Header from '../components/Header_Institution';
import '../components/boxStyles.css';
import '../components/textStyles.css';
import '../components/buttonStyles.css';

export default function InstitutionStatistics() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  // Φέρε τα courses του ιδρύματος
  useEffect(() => {
    fetch('http://localhost:8080/api/institution_service/institution/courses', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => setCourses(Array.isArray(data) ? data : []))
      .catch(() => setCourses([]));
  }, [token]);

  const handleCourseChange = (e) => {
    setSelectedCourse(e.target.value);
    setSelectedPeriod('');
    setStats(null);
    setError('');
  };

  const handlePeriodChange = (e) => {
    setSelectedPeriod(e.target.value);
    setStats(null);
    setError('');
  };

  const handleShowStats = async () => {
    if (!selectedCourse) {
      setError('Please select a course.');
      return;
    }
    setLoading(true);
    setStats(null);
    setError('');
    try {
      const res = await fetch(`http://localhost:8080/api/grading_service/grades/stats/${selectedCourse}`, {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const data = await res.json();
      if (res.ok) {
        setStats(data.overall_stats);
      } else {
        setError(data.message || 'Could not fetch statistics');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  // Βρες τις περιόδους για το επιλεγμένο μάθημα (αν υπάρχουν)
  const periods = selectedCourse
    ? (courses.find(c => c.code === selectedCourse)?.periods || ['Χειμερινό', 'Εαρινό'])
    : [];

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />

      <div className="box-default max-w-4xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">Available Course Statistics</div>
        </div>

        <form className="space-y-4 mt-4" onSubmit={e => { e.preventDefault(); handleShowStats(); }}>
          <div className="flex gap-4">
            <div className="flex-1">
              <label htmlFor="course" className="text-secondary">Course</label>
              <select
                name="course"
                id="course"
                value={selectedCourse}
                onChange={handleCourseChange}
                required
                className="box-form w-full"
              >
                <option value="">Select Course</option>
                {courses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label htmlFor="period" className="text-secondary">Period</label>
              <select
                name="period"
                id="period"
                value={selectedPeriod}
                onChange={handlePeriodChange}
                className="box-form w-full"
                disabled={!selectedCourse}
              >
                <option value="">Select Period</option>
                {periods.map((period, idx) => (
                  <option key={idx} value={period}>{period}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="btn-primary text-button mt-4" disabled={loading}>
            {loading ? 'Loading...' : 'Show Statistics'}
          </button>
        </form>

        {error && <div className="text-red-600 mt-4">{error}</div>}

        {stats && (
          <div className="mt-8">
            <div className="text-heading-md text-primary mb-2">Statistics</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="box-default">
                <div className="text-secondary">Average</div>
                <div className="text-primary text-2xl">{stats.avg?.toFixed(2)}</div>
              </div>
              <div className="box-default">
                <div className="text-secondary">Median</div>
                <div className="text-primary text-2xl">{stats.median?.toFixed(2)}</div>
              </div>
              <div className="box-default">
                <div className="text-secondary">Distribution</div>
                <div className="text-primary text-sm">
                  {stats.distribution &&
                    Object.entries(stats.distribution).map(([grade, count]) => (
                      <div key={grade}>{grade}: {count}</div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="box-default">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
      </div>
    </div>
  );
}
