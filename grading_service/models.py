import uuid
from datetime import datetime
from decimal import Decimal
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.dialects.postgresql import UUID

db = SQLAlchemy()

class GradeSheet(db.Model):
    __tablename__ = "grade_sheets"
    sheet_id     = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    course_code  = db.Column(db.String(50), nullable=False)
    instructor_id= db.Column(UUID(as_uuid=True), nullable=False)
    uploaded_at  = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    is_final     = db.Column(db.Boolean, nullable=False, default=False)

class GradeEntry(db.Model):
    __tablename__ = "grade_entries"
    entry_id     = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sheet_id     = db.Column(UUID(as_uuid=True),
                              db.ForeignKey("grade_sheets.sheet_id"),
                              nullable=False)
    student_code = db.Column(db.String(20), nullable=False)
    grade_value  = db.Column(db.Numeric(5,2), nullable=False)
    remarks      = db.Column(db.String(200), nullable=True)

class GradeStatistics(db.Model):
    __tablename__ = "grade_statistics"
    stats_id     = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sheet_id     = db.Column(UUID(as_uuid=True),
                              db.ForeignKey("grade_sheets.sheet_id"),
                              nullable=False,
                              unique=True)
    avg_grade    = db.Column(db.Numeric(5,2), nullable=False)
    median_grade = db.Column(db.Numeric(5,2), nullable=False)
    # διανομή μπορούμε να αποθηκεύσουμε ως JSON string: πχ { "10":3, "8":5, ... }
    distribution = db.Column(db.JSON, nullable=False)
