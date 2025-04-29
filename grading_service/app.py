from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from functools import wraps
from dotenv import load_dotenv
import jwt
import os
import pandas as pd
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
class GradeSheet(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    course_code = db.Column(db.String(50), nullable=False)
    instructor_id = db.Column(db.String(36), nullable=False)
    is_final = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.datetime.utcnow)

class GradeEntry(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    sheet_id = db.Column(db.String(36), db.ForeignKey('grade_sheet.id'), nullable=False)
    student_code = db.Column(db.String(20), nullable=False)
    grade_value = db.Column(db.Float, nullable=False)
    remarks = db.Column(db.String(200), nullable=True)

class GradeStatistics(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    sheet_id = db.Column(db.String(36), db.ForeignKey('grade_sheet.id'), nullable=False)
    avg = db.Column(db.Float, nullable=False)
    median = db.Column(db.Float, nullable=False)
    distribution = db.Column(db.JSON, nullable=False)

# Create all tables on first request
@app.before_first_request
def create_tables():
    db.create_all()

# JWT token decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('x-access-token')
        if not token:
            return jsonify({"message": "Token is missing!"}), 401
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
        except:
            return jsonify({"message": "Token is invalid!"}), 401
        return f(*args, **kwargs)
    return decorated

# Utility: Parse Excel file
def parse_excel(file):
    try:
        df = pd.read_excel(file)
        if not {'student_code', 'grade_value', 'remarks'}.issubset(df.columns):
            raise ValueError("Invalid Excel format. Missing required headers.")
        return df
    except Exception as e:
        raise ValueError(f"Error parsing Excel file: {str(e)}")

# Compute statistics
def compute_statistics(df):
    avg = df['grade_value'].mean()
    median = df['grade_value'].median()
    distribution = df['grade_value'].value_counts().to_dict()
    return {"avg": avg, "median": median, "distribution": distribution}

# Endpoints
@app.route('/grades/initial', methods=['POST'])
@token_required
def create_initial_grades():
    if 'file' not in request.files or not request.form.get('course_code') or not request.form.get('instructor_id'):
        return jsonify({"message": "Missing required fields"}), 400

    file = request.files['file']
    course_code = request.form['course_code']
    instructor_id = request.form['instructor_id']

    try:
        df = parse_excel(file)
    except ValueError as e:
        return jsonify({"message": str(e)}), 400

    # Create GradeSheet
    new_sheet = GradeSheet(course_code=course_code, instructor_id=instructor_id, is_final=False)
    db.session.add(new_sheet)
    db.session.commit()

    # Create GradeEntries
    entries = []
    for _, row in df.iterrows():
        entry = GradeEntry(sheet_id=new_sheet.id, student_code=row['student_code'], grade_value=row['grade_value'], remarks=row.get('remarks'))
        entries.append(entry)
    db.session.bulk_save_objects(entries)
    db.session.commit()

    # Compute and save statistics
    stats = compute_statistics(df)
    new_stats = GradeStatistics(sheet_id=new_sheet.id, avg=stats['avg'], median=stats['median'], distribution=stats['distribution'])
    db.session.add(new_stats)
    db.session.commit()

    return jsonify({"sheet_id": new_sheet.id, "entry_count": len(entries), "stats": stats}), 201

@app.route('/grades/final', methods=['POST'])
@token_required
def create_final_grades():
    if 'file' not in request.files or not request.form.get('course_code') or not request.form.get('instructor_id'):
        return jsonify({"message": "Missing required fields"}), 400

    file = request.files['file']
    course_code = request.form['course_code']
    instructor_id = request.form['instructor_id']

    try:
        df = parse_excel(file)
    except ValueError as e:
        return jsonify({"message": str(e)}), 400

    # Check if a final sheet already exists
    sheet = GradeSheet.query.filter_by(course_code=course_code, instructor_id=instructor_id, is_final=True).first()
    if sheet:
        # Delete existing entries and stats
        GradeEntry.query.filter_by(sheet_id=sheet.id).delete()
        GradeStatistics.query.filter_by(sheet_id=sheet.id).delete()
    else:
        # Create new GradeSheet
        sheet = GradeSheet(course_code=course_code, instructor_id=instructor_id, is_final=True)
        db.session.add(sheet)
        db.session.commit()

    # Create GradeEntries
    entries = []
    for _, row in df.iterrows():
        entry = GradeEntry(sheet_id=sheet.id, student_code=row['student_code'], grade_value=row['grade_value'], remarks=row.get('remarks'))
        entries.append(entry)
    db.session.bulk_save_objects(entries)
    db.session.commit()

    # Compute and save statistics
    stats = compute_statistics(df)
    new_stats = GradeStatistics(sheet_id=sheet.id, avg=stats['avg'], median=stats['median'], distribution=stats['distribution'])
    db.session.add(new_stats)
    db.session.commit()

    # Deduct 1 credit via credit_service
    credit_service_url = "http://credit_service:8003/purchases/deduct"
    response = requests.post(credit_service_url, json={"amount": 1})
    if response.status_code != 200:
        return jsonify({"message": "Failed to deduct credit"}), 400

    return jsonify({"sheet_id": sheet.id, "entry_count": len(entries), "stats": stats}), 201

@app.route('/grades/sheet/<sheet_id>', methods=['GET'])
@token_required
def get_sheet(sheet_id):
    sheet = GradeSheet.query.get(sheet_id)
    if not sheet:
        return jsonify({"message": "Sheet not found"}), 404

    entries = GradeEntry.query.filter_by(sheet_id=sheet.id).all()
    stats = GradeStatistics.query.filter_by(sheet_id=sheet.id).first()

    return jsonify({
        "sheet_id": sheet.id,
        "course_code": sheet.course_code,
        "instructor_id": sheet.instructor_id,
        "is_final": sheet.is_final,
        "entries": [{"student_code": e.student_code, "grade_value": e.grade_value, "remarks": e.remarks} for e in entries],
        "stats": {"avg": stats.avg, "median": stats.median, "distribution": stats.distribution}
    }), 200

@app.route('/grades/stats/<course_code>', methods=['GET'])
@token_required
def get_course_stats(course_code):
    sheets = GradeSheet.query.filter_by(course_code=course_code, is_final=True).all()
    if not sheets:
        return jsonify({"message": "No final sheets found for this course"}), 404

    all_grades = []
    for sheet in sheets:
        entries = GradeEntry.query.filter_by(sheet_id=sheet.id).all()
        all_grades.extend([e.grade_value for e in entries])

    if not all_grades:
        return jsonify({"message": "No grades found"}), 404

    df = pd.DataFrame(all_grades, columns=['grade_value'])
    stats = compute_statistics(df)

    return jsonify({"course_code": course_code, "overall_stats": stats}), 200

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"}), 200

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8004))
    app.run(host="0.0.0.0", port=port)

