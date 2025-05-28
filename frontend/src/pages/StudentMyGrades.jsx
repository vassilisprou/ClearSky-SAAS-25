import React, { useState } from 'react';
import Header from '../components/Header_Student';
import '../components/boxStyles.css';
import '../components/buttonStyles.css';
import '../components/textStyles.css';

const mockRequests = [
  {
    id: 2,
    course: 'Software II',
    period: 'Spring 2025',
    gradingstatus: 'open',
    reviewRequested: false,
  },
  {
    id: 1,
    course: 'Math 101',
    period: 'Fall 2024',
    gradingstatus: 'closed',
    reviewRequested: true,
    reviewStatus: 'pending',
    instructorMessage: 'We are reviewing your request.',
    attachmentUrl: 'https://example.com/file.pdf',
  },
];

const mockRequestsGrades = [
  {
    id: 1,
    course: 'Math 101',
    period: 'Fall 2024',
    gradingstatus: 'closed',
    grade: {
      total: 96,
      questions: [
        { q: 'Q1', score: 9 },
        { q: 'Q2', score: 10 },
        { q: 'Q3', score: 8 },
        { q: 'Q4', score: 9 },
        { q: 'Q5', score: 9 },
      ],
    },
  },
  {
    id: 2,
    course: 'Software II',
    period: 'Spring 2025',
    gradingstatus: 'open',
    grade: {
      total: 100,
      questions: [
        { q: 'Q1', score: 9 },
        { q: 'Q2', score: 10 },
        { q: 'Q3', score: 8 },
        { q: 'Q4', score: 9 },
        { q: 'Q5', score: 9 },
      ],
    },
  },
];

export default function MyGradesPage() {
  const [activeReply, setActiveReply] = useState(null);
  const [activeReviewForm, setActiveReviewForm] = useState(null);
  const [selectedGrade, setSelectedGrade] = useState(null);
  const [viewedReviewId, setViewedReviewId] = useState(null);
  const [formData, setFormData] = useState({ action: '', message: '', attachment: null });
  const [reviewMessages, setReviewMessages] = useState({});

  const handleReviewClick = (id) => setActiveReviewForm(id);

  const handleReviewChange = (e, id) => {
    setReviewMessages((prev) => ({ ...prev, [id]: e.target.value }));
  };

  const handleReviewSubmit = (id) => {
    alert(`Review request for ID ${id} submitted:\n${reviewMessages[id]}`);
    setActiveReviewForm(null);
  };

  const handleReplyClick = (id) => {
    setActiveReply(id);
    setFormData({ action: '', message: '', attachment: null });
  };

  const handleReviewStatusClick = (id) => setViewedReviewId(id);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData((prev) => ({ ...prev, [name]: files ? files[0] : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Submitted reply:', formData);
    alert('Reply submitted!');
    setActiveReply(null);
  };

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
              <th className="p-2">Course Name</th>
              <th className="p-2">Exam Period</th>
              <th className="p-2">Status</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {mockRequests.map((req) => {
              const gradeData = mockRequestsGrades.find(
                (g) => g.course === req.course && g.period === req.period
              );

              return (
                <React.Fragment key={req.id}>
                  <tr className="text-secondary border-b">
                    <td className="p-2">{req.course}</td>
                    <td className="p-2">{req.period}</td>
                    <td className="p-2">{req.gradingstatus}</td>
                    <td className="p-2">
                      <button
                        className="btn text-button"
                        onClick={() => setSelectedGrade(gradeData?.grade || null)}
                      >
                        My Grade
                      </button>

                      <button
                        className={`ml-2 ${req.gradingstatus === 'open' && !req.reviewRequested ? 'btn text-button' : 'btn-disabled text-button'}`}
                        onClick={() => handleReviewClick(req.id)}
                        disabled={req.gradingstatus !== 'open' || req.reviewRequested}
                      >
                        Ask for review
                      </button>

                      <button
                        className={`ml-2 ${req.reviewRequested ? 'btn text-button' : 'btn-disabled text-button'}`}
                        onClick={() => handleReviewStatusClick(req.id)}
                        disabled={!req.reviewRequested}
                      >
                        View review status
                      </button>
                    </td>
                  </tr>

                  {activeReply === req.id && (
                    <tr>
                      <td colSpan="4" className="box-default">
                        <form onSubmit={handleSubmit}>
                          <label className="text-secondary">Action</label>
                          <select
                            name="action"
                            required
                            value={formData.action}
                            onChange={handleChange}
                            className="box-form"
                          >
                            <option value="">Select...</option>
                            <option value="accept">Total accept</option>
                            <option value="partial">Partial accept</option>
                            <option value="reject">Reject</option>
                          </select>

                          <label className="text-secondary mt-4">Instructor's Message</label>
                          <textarea
                            name="message"
                            value={formData.message}
                            onChange={handleChange}
                            className="box-form"
                            rows={4}
                            placeholder="Your response..."
                          ></textarea>

                          <input
                            type="file"
                            name="attachment"
                            onChange={handleChange}
                            className="mt-2"
                          />
                          <button type="submit" className="btn-sameline text-button mt-2">
                            Upload Reply Attachment
                          </button>
                        </form>
                      </td>
                    </tr>
                  )}

                  {activeReviewForm === req.id && (
                    <tr>
                      <td colSpan="4">
                        <div className="box-default mt-2 p-4">
                          <label className="text-secondary block mb-2">
                            Message to Instructor:
                          </label>
                          <textarea
                            rows="4"
                            className="box-form w-full mb-2"
                            value={reviewMessages[req.id] || ''}
                            onChange={(e) => handleReviewChange(e, req.id)}
                            placeholder="Explain why you want a review..."
                          />
                          <button
                            className="btn-primary text-button"
                            onClick={() => handleReviewSubmit(req.id)}
                          >
                            Submit Review Request
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedGrade && (
        <div className="box-grade mt-6">
          <div className="box-header">
            <div className="text-primary">My Grade</div>
          </div>
          <div className="text-secondary mb-2">
            Total Grade: {selectedGrade.total}
            {selectedGrade.questions.map((q, index) => (
              <div key={index} className="box-small text-secondary">
                {q.q}: {q.score}
              </div>
            ))}
          </div>
        </div>
      )}

      {viewedReviewId && (() => {
        const req = mockRequests.find((r) => r.id === viewedReviewId);
        if (!req?.reviewRequested) return null;

        return (
          <div className="box-default max-w-5xl mx-auto mt-6 p-4">
            <p className="text-secondary">
              <strong>Status:</strong> {req.reviewStatus?.toUpperCase() || 'PENDING'}
            </p>
            <p className="text-secondary mt-2">
              <strong>Instructor's Message:</strong> {req.instructorMessage || 'No message provided.'}
            </p>

            {req.attachmentUrl && (
              <a
                href={req.attachmentUrl}
                className="btn text-button mt-2 inline-block"
                download
                target="_blank"
                rel="noopener noreferrer"
              >
                Download Attachment
              </a>
            )}

            <button
              className="btn text-button mt-2 ml-4"
              onClick={() => handleReviewClick(req.id)}
            >
              Resend Review Request
            </button>
          </div>
        );
      })()}

      <div className="box-default mt-6">
        <div className="box-header">
          <div className="text-primary">Message Area</div>
        </div>
      </div>
    </div>
  );
}
