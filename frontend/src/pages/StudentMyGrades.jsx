import React, { useEffect, useState } from 'react';
import Header from '../components/Header_Student';
import '../components/boxStyles.css';
import '../components/buttonStyles.css';
import '../components/textStyles.css';

// Helper to decode JWT and get studentId
function getStudentIdFromToken(token) {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id || payload.studentId || localStorage.getItem('user_id');
  } catch {
    return localStorage.getItem('user_id');
  }
}

export default function MyGradesPage() {
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGradeIdx, setSelectedGradeIdx] = useState(null);
  const [error, setError] = useState(null);
  const [reviewIdx, setReviewIdx] = useState(null);
  const [reviewText, setReviewText] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [studentCode, setStudentCode] = useState('');

  const token = localStorage.getItem('token');
  const studentId = getStudentIdFromToken(token);

  // Fetch student code
  useEffect(() => {
    if (!token) return;
    fetch('http://localhost:8080/api/user_service/users/me', {
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(res => res.ok ? res.json() : {})
      .then(data => setStudentCode(data.student_code || ''));
  }, [token]);

  // Fetch grades on mount (calls the actual backend endpoint you have)
  useEffect(() => {
    if (!studentId || !token) {
      setError('Not authenticated');
      setLoading(false);
      return;
    }
    setLoading(true);
    console.log("Token used for grades fetch:", token);
    fetch('http://localhost:8080/api/grading_service/student/grades', {
      method: 'GET',
      headers:
        {
          'Authorization': 'Bearer ' + token
          // ΜΗΝ βάζεις 'Content-Type' για GET!
        }
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Failed to fetch grades');
        }
        return res.json();
      })
      .then((data) => {
        // Adapt the backend format to the UI format if needed
        // Example: [{course_code, grade_value, remarks}]
        setGrades(
          Array.isArray(data)
            ? data.map((g) => ({
                entry_id: g.entry_id,
                course: g.course_code || g.course_id || '—',
                course_code: g.course_code || g.course_id || '', // <-- ΠΡΟΣΘΕΣΕ αυτό!
                period: g.period || '—',
                status: 'closed', // You can adjust this if you have status info
                grade: {
                  total: g.grade_value,
                  questions: g.questions || []
                },
                remarks: g.remarks || '',
                reviewRequested: false // No review logic in backend yet
              }))
            : []
        );
        setError(null);
      })
      .catch((err) => {
        setGrades([]);
        setError(err.message || 'Failed to fetch grades');
      })
      .finally(() => setLoading(false));
  }, [studentId, token]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 px-4 py-8">
        <Header />
        <div className="box-default max-w-5xl mx-auto mt-6 text-red-600">
          {error}
        </div>
      </div>
    );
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
              <th className="p-2">Course</th>
              <th className="p-2">Period</th>
              <th className="p-2">Status</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {grades.length === 0 && (
              <tr>
                <td colSpan={4} className="p-4 text-center text-secondary">
                  No grades found.
                </td>
              </tr>
            )}
            {grades.map((g, idx) => (
              <React.Fragment key={g.course + g.period + idx}>
                <tr className="text-secondary border-b">
                  <td className="p-2">{g.course}</td>
                  <td className="p-2">{g.period}</td>
                  <td className="p-2">{g.status}</td>
                  <td className="p-2">
                    <button
                      className="btn text-button"
                      onClick={() =>
                        setSelectedGradeIdx(selectedGradeIdx === idx ? null : idx)
                      }
                    >
                      My Grade
                    </button>
                    <button
                      className="btn text-button ml-2"
                      onClick={() => {
                        setReviewIdx(idx);
                        setReviewText('');
                        setReviewMessage('');
                      }}
                    >
                      Request Review
                    </button>
                  </td>
                </tr>
                {selectedGradeIdx === idx && g.grade && (
                  <tr>
                    <td colSpan={4}>
                      <div className="box-default mt-2 p-4">
                        <div>
                          <strong>Total Grade:</strong> {g.grade.total}
                        </div>
                        {g.grade.questions && g.grade.questions.length > 0 && (
                          <div className="mt-2">
                            <strong>Questions:</strong>
                            <ul className="ml-4">
                              {g.grade.questions.map((q, i) => (
                                <li key={i}>
                                  {q.q}: {q.score}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {g.remarks && (
                          <div className="mt-2">
                            <strong>Remarks:</strong> {g.remarks}
                          </div>
                        )}
                        {/* Φόρμα αναθεώρησης */}
                        {reviewIdx === idx && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setReviewMessage('');
                              console.log("Token used for review fetch:", token);
                              console.log("Review request body:", {
                                entry_id: g.entry_id,
                                student_code: studentId,
                                reason: reviewText
                              });
                              try {
                                const res = await fetch('http://localhost:8080/api/review_service/reviews', {
                                  method: 'POST',
                                  headers: {
                                    'Authorization': 'Bearer ' + token,
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    entry_id: g.entry_id,
                                    student_code: studentCode,
                                    course_code: g.course_code, // <-- ΜΟΝΟ αυτό!
                                    reason: reviewText
                                  })
                                });
                                const data = await res.json();
                                console.log("Review response:", data);
                                if (res.ok) {
                                  setReviewMessage('Review request submitted!');
                                  setReviewIdx(null);
                                } else {
                                  setReviewMessage(data.message || 'Failed to submit review request');
                                }
                              } catch {
                                setReviewMessage('Network error');
                              }
                            }}
                            className="mt-4"
                          >
                            <label className="text-secondary">Reason for review:</label>
                            <textarea
                              className="box-form w-full mt-2"
                              value={reviewText}
                              onChange={e => setReviewText(e.target.value)}
                              required
                              rows={2}
                            />
                            <button type="submit" className="btn-primary text-button mt-2">
                              Submit Review Request
                            </button>
                            {reviewMessage && <div className="text-secondary mt-2">{reviewMessage}</div>}
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
