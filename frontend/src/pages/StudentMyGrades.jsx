import React, { useEffect, useState } from 'react';
import Header from '../components/Header_Student';
import '../components/boxStyles.css';
import '../components/buttonStyles.css';
import '../components/textStyles.css';

export default function MyGradesPage() {
  const [grades, setGrades] = useState([]);
  const [activeReviewForm, setActiveReviewForm] = useState(null);
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [reviewMessages, setReviewMessages] = useState({});
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('token');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const gradesRes = await fetch('http://localhost:8080/api/grading_service/student/grades', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const gradesData = await gradesRes.json();
        if (!Array.isArray(gradesData)) {
          setGrades([]);
          alert(gradesData.message || "Failed to fetch grades");
        } else {
          setGrades(gradesData);
        }
      } catch {
        alert('Failed to fetch data');
        setGrades([]);
      }
      setLoading(false);
    }
    fetchData();
  }, [token]);

  const submitReviewRequest = async (courseCode) => {
    try {
      const response = await fetch('http://localhost:8080/api/grading_service/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          course_code: courseCode,
          message: reviewMessages[courseCode]
        })
      });
      if (response.ok) {
        alert('Review request submitted successfully!');
      } else {
        alert('Failed to submit review request.');
      }
    } catch {
      alert('Network error');
    }
    setActiveReviewForm(null);
  };

  const handleReviewClick = (courseCode) => setActiveReviewForm(courseCode);

  const handleReviewChange = (e, courseCode) => {
    setReviewMessages((prev) => ({ ...prev, [courseCode]: e.target.value }));
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <Header />
      <div className="box-default max-w-5xl mx-auto mt-6">
        <div className="box-header">
          <div className="text-primary">My Grades</div>
        </div>
        <table className="w-full mt-4 text-left border-collapse">
          <thead>
            <tr className="text-secondary border-b border-gray-400">
              <th className="p-2">Course Code</th>
              <th className="p-2">Grade</th>
              <th className="p-2">Remarks</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {grades.map((g) => (
              <React.Fragment key={g.course_code}>
                <tr className="text-secondary border-b">
                  <td className="p-2">{g.course_code}</td>
                  <td className="p-2">{g.grade_value}</td>
                  <td className="p-2">{g.remarks || '-'}</td>
                  <td className="p-2">
                    <button
                      className="btn text-button"
                      onClick={() => setSelectedGrade(g)}
                    >
                      View Details
                    </button>
                    <button
                      className="ml-2 btn text-button"
                      onClick={() => handleReviewClick(g.course_code)}
                    >
                      Ask for review
                    </button>
                  </td>
                </tr>
                {activeReviewForm === g.course_code && (
                  <tr>
                    <td colSpan="4">
                      <div className="box-default mt-2 p-4">
                        <label className="text-secondary block mb-2">
                          Message to Instructor:
                        </label>
                        <textarea
                          rows="4"
                          className="box-form w-full mb-2"
                          value={reviewMessages[g.course_code] || ''}
                          onChange={(e) => handleReviewChange(e, g.course_code)}
                          placeholder="Explain why you want a review..."
                        />
                        <button
                          className="btn-primary text-button"
                          onClick={() => submitReviewRequest(g.course_code)}
                        >
                          Submit Review Request
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {selectedGrade && (
        <div className="box-grade mt-6">
          <div className="box-header">
            <div className="text-primary">My Grade Details</div>
          </div>
          <div className="text-secondary mb-2">
            Course: {selectedGrade.course_code}<br />
            Grade: {selectedGrade.grade_value}<br />
            Remarks: {selectedGrade.remarks || '-'}
          </div>
        </div>
      )}
    </div>
  );
}
