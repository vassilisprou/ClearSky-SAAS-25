import React, { useState } from 'react';
import Header from '../components/Header_Teacher';
import '../components/boxStyles.css';
import '../components/buttonStyles.css';
import '../components/textStyles.css';

const mockRequests = [
  { id: 1, course: 'Software II', period: 'Spring 2025', student: 'John Doe' },
  { id: 2, course: 'Math 101', period: 'Fall 2024', student: 'Jane Smith' },
];

export default function ReviewRequestsPage() {
  const [activeReply, setActiveReply] = useState(null);
  const [formData, setFormData] = useState({
    action: '',
    message: '',
    attachment: null,
  });

  const handleReplyClick = (id) => {
    setActiveReply(id);
    setFormData({ action: '', message: '', attachment: null });
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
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
          <div className="text-primary">Grade Review Requests</div>
        </div>

        <table className="w-full mt-4 text-left border-collapse">
          <thead>
            <tr className="text-secondary border-b border-gray-400">
              <th className="p-2">Course</th>
              <th className="p-2">Exam Period</th>
              <th className="p-2">Student</th>
              <th className="p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {mockRequests.map((req) => (
              <React.Fragment key={req.id}>
                <tr className="text-secondary border-b">
                  <td className="p-2">{req.course}</td>
                  <td className="p-2">{req.period}</td>
                  <td className="p-2">{req.student}</td>
                  <td className="p-2">
                    <button
                      className="btn text-button"
                      onClick={() => handleReplyClick(req.id)}
                    >
                      Reply
                    </button>
                  </td>
                </tr>
                {activeReply === req.id && (
                 
                    <td colSpan="4" className="box-default">
                      <form onSubmit={handleSubmit} >
                        <div>
                          <label className="text-secondary">Action</label>
                          <div>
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
                          </select></div>
                        </div>

                        <div>
                          <label className="text-secondary">Instructor's Message</label>
                          <div><textarea
                            name="message"
                            value={formData.message}
                            onChange={handleChange}
                            className="box-form"
                            rows={4}
                            placeholder="Your response..."
                          ></textarea></div>
                        </div>

                        <div>
                          <input
                            type="file"
                            name="attachment"
                            onChange={handleChange}
                            
                          />
                          <button type="submit" className="btn-sameline text-button ">Upload Reply Attachment</button>

                        </div>

                        <div>
                          
                        </div>
                      </form>
                    </td>
                 
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="box-default">
        <div className="box-header">
            <div className="text-primary">Message Area</div>
        </div>
      </div>
    </div>
  );
}
