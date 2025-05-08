from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from functools import wraps
from dotenv import load_dotenv
import jwt
import os
import datetime
import uuid
import requests

# Load environment variables from .env
load_dotenv()

# Initialize Flask app and SQLAlchemy
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///data.db')
app.config['SECRET_KEY'] = os.getenv('JWT_SECRET', 'your_secret_key')
db = SQLAlchemy(app)

# Models
class ReviewStatus:
    PENDING = "PENDING"
    ADDRESSED = "ADDRESSED"

class ReviewRequest(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    entry_id = db.Column(db.String(36), nullable=False)
    student_code = db.Column(db.String(20), nullable=False)
    reason = db.Column(db.String(500), nullable=False)
    status = db.Column(db.String(20), nullable=False, default=ReviewStatus.PENDING)
    requested_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class ReviewResponse(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    request_id = db.Column(db.String(36), db.ForeignKey('review_request.id'), nullable=False)
    instructor_id = db.Column(db.String(36), nullable=False)
    new_grade_value = db.Column(db.Float, nullable=True)
    comments = db.Column(db.String(500), nullable=False)
    responded_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

# Create all tables on first request
with app.app_context():
    db.create_all()

# JWT token decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({"message": "Token is missing!"}), 401
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired!"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Token is invalid!"}), 401
        return f(data, *args, **kwargs)
    return decorated

# Endpoints
@app.route('/reviews', methods=['POST'])
@token_required
def create_review_request(user_data):
    if user_data.get('role') != 'student':
        return jsonify({"message": "Unauthorized"}), 403

    data = request.get_json()
    if not data.get('entry_id') or not data.get('student_code') or not data.get('reason'):
        return jsonify({"message": "Missing required fields"}), 400

    new_request = ReviewRequest(
        entry_id=data['entry_id'],
        student_code=data['student_code'],
        reason=data['reason']
    )
    db.session.add(new_request)
    db.session.commit()

    return jsonify({
        "id": new_request.id,
        "entry_id": new_request.entry_id,
        "student_code": new_request.student_code,
        "reason": new_request.reason,
        "status": new_request.status,
        "requested_at": new_request.requested_at
    }), 201

@app.route('/reviews', methods=['GET'])
@token_required
def get_review_requests(user_data):
    status = request.args.get('status')
    if user_data.get('role') == 'instructor':
        # Instructor can view all requests, optionally filtered by status
        query = ReviewRequest.query
        if status:
            query = query.filter_by(status=status)
        requests = query.all()
    elif user_data.get('role') == 'student':
        # Students can only view their own requests
        requests = ReviewRequest.query.filter_by(student_code=user_data['student_code']).all()
    else:
        return jsonify({"message": "Unauthorized"}), 403

    return jsonify([{
        "id": req.id,
        "entry_id": req.entry_id,
        "student_code": req.student_code,
        "reason": req.reason,
        "status": req.status,
        "requested_at": req.requested_at
    } for req in requests]), 200

@app.route('/reviews/<request_id>', methods=['GET'])
@token_required
def get_review_request(user_data, request_id):
    review_request = ReviewRequest.query.get(request_id)
    if not review_request:
        return jsonify({"message": "Review request not found"}), 404

    if user_data.get('role') == 'student' and review_request.student_code != user_data['student_code']:
        return jsonify({"message": "Unauthorized"}), 403

    return jsonify({
        "id": review_request.id,
        "entry_id": review_request.entry_id,
        "student_code": review_request.student_code,
        "reason": review_request.reason,
        "status": review_request.status,
        "requested_at": review_request.requested_at
    }), 200

@app.route('/reviews/<request_id>/respond', methods=['PUT'])
@token_required
def respond_to_review_request(user_data, request_id):
    if user_data.get('role') != 'instructor':
        return jsonify({"message": "Unauthorized"}), 403

    data = request.get_json()
    if not data.get('instructor_id') or not data.get('comments'):
        return jsonify({"message": "Missing required fields"}), 400

    review_request = ReviewRequest.query.get(request_id)
    if not review_request or review_request.status != ReviewStatus.PENDING:
        return jsonify({"message": "Review request not found or already addressed"}), 404

    # Create ReviewResponse
    new_response = ReviewResponse(
        request_id=review_request.id,
        instructor_id=data['instructor_id'],
        new_grade_value=data.get('new_grade_value'),
        comments=data['comments']
    )
    db.session.add(new_response)

    # Update ReviewRequest status
    review_request.status = ReviewStatus.ADDRESSED
    db.session.commit()

    # If new_grade_value is provided, call grading_service to update the grade
    if data.get('new_grade_value'):
        grading_service_url = f"http://grading_service:8004/grades/entry/{review_request.entry_id}"
        response = requests.post(grading_service_url, json={"grade_value": data['new_grade_value']})
        if response.status_code != 200:
            return jsonify({"message": "Failed to update grade in grading_service"}), 400

    return jsonify({
        "id": new_response.id,
        "request_id": new_response.request_id,
        "instructor_id": new_response.instructor_id,
        "new_grade_value": new_response.new_grade_value,
        "comments": new_response.comments,
        "responded_at": new_response.responded_at
    }), 200

@app.route('/reviews/<request_id>', methods=['DELETE'])
@token_required
def delete_review_request(user_data, request_id):
    review_request = ReviewRequest.query.get(request_id)
    if not review_request:
        return jsonify({"message": "Review request not found"}), 404

    # Allow only the student who created the request or an instructor to delete it
    if user_data.get('role') == 'student' and review_request.student_code != user_data['student_code']:
        return jsonify({"message": "Unauthorized"}), 403
    if user_data.get('role') == 'instructor' and review_request.status != ReviewStatus.PENDING:
        return jsonify({"message": "Only pending requests can be deleted by instructors"}), 403

    db.session.delete(review_request)
    db.session.commit()
    return '', 204

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"}), 200

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8005))
    app.run(host="0.0.0.0", port=port)

