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
with app.app_context():
    db.create_all()

# JWT token decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"message": "Token is missing or invalid!"}), 401
        token = auth_header.split(" ")[1]
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = {"id": data["id"], "role": data["role"]}
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired!"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Invalid token!"}), 401
        return f(current_user, *args, **kwargs)
    return decorated

# Roles required decorator
def roles_required(*roles):
    def decorator(f):
        @wraps(f)
        def decorated(current_user, *args, **kwargs):
            if current_user["role"] not in roles:
                return jsonify({"message": "You do not have permission to access this resource!"}), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator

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
@roles_required("INSTRUCTOR")
def create_initial_grades(current_user):
    if 'file' not in request.files or not request.form.get('course_code') or not request.form.get('instructor_id'):
        return jsonify({"message": "Missing required fields"}), 400

    file = request.files['file']
    course_code = request.form['course_code']
    instructor_id = request.form['instructor_id']
    institution_id = request.form['institution_id']


    required_headers = {'Αριθμός Μητρώου', 'Βαθμολογία'}

    try:
        # preview first rows
        preview = pd.read_excel(file, header=None, nrows=20)
        header_row = None
        for i, row in preview.iterrows():
            vals = set(map(str, row.values))
            if required_headers.issubset(vals):
                header_row = i
                break
        if header_row is None:
            return jsonify({"message": "Invalid Excel format. Missing Greek headers."}), 400

        # reset stream and read with correct header
        file.stream.seek(0)
        df = pd.read_excel(file, header=header_row)

        missing = required_headers - set(df.columns)
        if missing:
            return jsonify({"message": f"Invalid Excel format. Missing headers: {list(missing)}"}), 400

        codes = df['Αριθμός Μητρώου']
        values = df['Βαθμολογία']

    except Exception as e:
        return jsonify({"message": f"Error processing Excel file: {e}"}), 400

    # create sheet
    sheet = GradeSheet(course_code=course_code, instructor_id=instructor_id, is_final=False)
    db.session.add(sheet)
    db.session.commit()

    # create entries
    entries = [
        GradeEntry(sheet_id=sheet.id, student_code=str(c), grade_value=float(v))
        for c, v in zip(codes, values)
    ]
    db.session.bulk_save_objects(entries)
    db.session.commit()

    # compute & store stats
    df_clean = df.rename(columns={
        'Αριθμός Μητρώου': 'student_code',
        'Βαθμολογία':     'grade_value'
    })
    stats = compute_statistics(df_clean)
    gs = GradeStatistics(
        sheet_id=sheet.id,
        avg=stats['avg'],
        median=stats['median'],
        distribution=stats['distribution']
    )
    db.session.add(gs)
    db.session.commit()

    return jsonify({
        "sheet_id":    sheet.id,
        "entry_count": len(entries),
        "stats":       stats
    }), 201


@app.route('/grades/final', methods=['POST'])
@token_required
@roles_required("INSTRUCTOR")
def create_final_grades(current_user):
    if 'file' not in request.files or not request.form.get('course_code') or not request.form.get('instructor_id'):
        return jsonify({"message": "Missing required fields"}), 400

    file = request.files['file']
    course_code = request.form['course_code']
    instructor_id = request.form['instructor_id']
    institution_id = request.form['institution_id']


    required_headers = {'Αριθμός Μητρώου', 'Βαθμολογία'}

    try:
        preview = pd.read_excel(file, header=None, nrows=20)
        header_row = None
        for i, row in preview.iterrows():
            vals = set(map(str, row.values))
            if required_headers.issubset(vals):
                header_row = i
                break
        if header_row is None:
            return jsonify({"message": "Invalid Excel format. Missing Greek headers."}), 400

        file.stream.seek(0)
        df = pd.read_excel(file, header=header_row)

        missing = required_headers - set(df.columns)
        if missing:
            return jsonify({"message": f"Invalid Excel format. Missing headers: {list(missing)}"}), 400

        codes  = df['Αριθμός Μητρώου']
        values = df['Βαθμολογία']

    except Exception as e:
        return jsonify({"message": f"Error processing Excel file: {e}"}), 400

    # find or create final sheet
    sheet = GradeSheet.query.filter_by(
        course_code=course_code, instructor_id=instructor_id, is_final=True
    ).first()
    if sheet:
        GradeEntry.query.filter_by(sheet_id=sheet.id).delete()
        GradeStatistics.query.filter_by(sheet_id=sheet.id).delete()
    else:
        sheet = GradeSheet(course_code=course_code, instructor_id=instructor_id, is_final=True)
        db.session.add(sheet)
        db.session.commit()

    # create entries
    entries = [
        GradeEntry(sheet_id=sheet.id, student_code=str(c), grade_value=float(v))
        for c, v in zip(codes, values)
    ]
    db.session.bulk_save_objects(entries)
    db.session.commit()

    # compute & store stats
    df_clean = df.rename(columns={
        'Αριθμός Μητρώου': 'student_code',
        'Βαθμολογία':     'grade_value'
    })
    stats = compute_statistics(df_clean)
    gs = GradeStatistics(
        sheet_id=sheet.id,
        avg=stats['avg'],
        median=stats['median'],
        distribution=stats['distribution']
    )
    db.session.add(gs)
    db.session.commit()

    # Deduct 1 credit via institution_service
    inst_base = os.getenv("INSTITUTION_SERVICE_URL", "http://localhost:8002")
    deduct_url = f"{inst_base}/institutions/{institution_id}/balance/deduct"
    resp = requests.post(
        deduct_url,
        json={"amount": 1},
        headers={"Authorization": request.headers.get("Authorization")}
    )
    if resp.status_code != 200:
        return jsonify({"message": "Failed to deduct credit"}), 400

    return jsonify({
        "sheet_id":    sheet.id,
        "entry_count": len(entries),
        "stats":       stats
    }), 201

@app.route('/grades/sheet/<sheet_id>', methods=['GET'])
@token_required
@roles_required("INSTRUCTOR", "STUDENT")
def get_sheet(current_user, sheet_id):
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
@roles_required("INSTRUCTOR", "STUDENT", "INSTITUTION_REP")
def get_course_stats(current_user, course_code):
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