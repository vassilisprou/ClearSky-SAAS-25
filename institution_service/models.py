import uuid
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.dialects.postgresql import UUID

db = SQLAlchemy()

class Institution(db.Model):
    __tablename__ = "institutions"
    institution_id = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name           = db.Column(db.String(120), nullable=False)
    address        = db.Column(db.String(200), nullable=True)
    contact_email  = db.Column(db.String(120), nullable=False)

class Representative(db.Model):
    __tablename__ = "representatives"
    rep_id         = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id        = db.Column(UUID(as_uuid=True), nullable=False)
    institution_id = db.Column(UUID(as_uuid=True), db.ForeignKey("institutions.institution_id"), nullable=False)

class CreditBalance(db.Model):
    __tablename__ = "credit_balances"
    institution_id    = db.Column(UUID(as_uuid=True),
                                  db.ForeignKey("institutions.institution_id"),
                                  primary_key=True)
    available_credits = db.Column(db.Integer, nullable=False, default=0)
