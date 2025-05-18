from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from functools import wraps
from dotenv import load_dotenv
import jwt
import datetime
import os
import uuid

# Load environment variables from .env
load_dotenv()

# Initialize Flask app and SQLAlchemy
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///data.db')
app.config['SECRET_KEY'] = os.getenv('JWT_SECRET', 'your_secret_key')
db = SQLAlchemy(app)

# Models
class Institution(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(120), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    contact_email = db.Column(db.String(120), nullable=False, unique=True)

class CreditBalance(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    institution_id = db.Column(db.String(36), db.ForeignKey('institution.id'), nullable=False)
    available_credits = db.Column(db.Integer, nullable=False, default=0)

class Representative(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    institution_id = db.Column(db.String(36), db.ForeignKey('institution.id'), nullable=False)
    user_id = db.Column(db.String(36), nullable=False)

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

# Endpoints
@app.route('/institutions', methods=['POST'])
@token_required
@roles_required("INSTITUTION_REP")
def create_institution(current_user):
    data = request.get_json()
    new_institution = Institution(
        name=data['name'],
        address=data['address'],
        contact_email=data['contact_email']
    )
    db.session.add(new_institution)
    db.session.commit()

    # Initialize CreditBalance
    new_balance = CreditBalance(institution_id=new_institution.id, available_credits=0)
    db.session.add(new_balance)
    db.session.commit()

    return jsonify({
        "id": new_institution.id,
        "name": new_institution.name,
        "address": new_institution.address,
        "contact_email": new_institution.contact_email
    }), 201

@app.route('/institutions/<institution_id>', methods=['GET'])
@token_required
@roles_required("INSTITUTION_REP", "INSTRUCTOR")
def get_institution(current_user, institution_id):
    institution = Institution.query.get(institution_id)
    if not institution:
        return jsonify({"message": "Institution not found"}), 404

    balance = CreditBalance.query.filter_by(institution_id=institution_id).first()
    return jsonify({
        "id": institution.id,
        "name": institution.name,
        "address": institution.address,
        "contact_email": institution.contact_email,
        "available_credits": balance.available_credits if balance else 0
    }), 200

@app.route('/institutions/<institution_id>', methods=['PUT'])
@token_required
@roles_required("INSTITUTION_REP")
def update_institution(current_user, institution_id):
    institution = Institution.query.get(institution_id)
    if not institution:
        return jsonify({"message": "Institution not found"}), 404

    data = request.get_json()
    institution.name = data.get('name', institution.name)
    institution.address = data.get('address', institution.address)
    institution.contact_email = data.get('contact_email', institution.contact_email)
    db.session.commit()

    return jsonify({
        "id": institution.id,
        "name": institution.name,
        "address": institution.address,
        "contact_email": institution.contact_email
    }), 200

@app.route('/institutions/<institution_id>/balance/add', methods=['POST'])
@token_required
@roles_required("INSTITUTION_REP", "INSTRUCTOR")
def add_credits(current_user, institution_id):
    data = request.get_json()
    amount = data.get('amount', 0)

    balance = CreditBalance.query.filter_by(institution_id=institution_id).first()
    if not balance:
        return jsonify({"message": "Institution not found"}), 404

    balance.available_credits += amount
    db.session.commit()

    return jsonify({"available_credits": balance.available_credits}), 200

@app.route('/institutions/<institution_id>/balance/deduct', methods=['POST'])
@token_required
@roles_required("INSTITUTION_REP", "INSTRUCTOR")
def deduct_credits(current_user, institution_id):
    data = request.get_json()
    amount = data.get('amount', 0)

    balance = CreditBalance.query.filter_by(institution_id=institution_id).first()
    if not balance:
        return jsonify({"message": "Institution not found"}), 404

    if balance.available_credits < amount:
        return jsonify({"message": "Not enough credits"}), 400

    balance.available_credits -= amount
    db.session.commit()

    return jsonify({"available_credits": balance.available_credits}), 200

@app.route('/institutions/<institution_id>/representatives', methods=['POST'])
@token_required
@roles_required("INSTITUTION_REP")
def add_representative(current_user, institution_id):
    data = request.get_json()
    new_representative = Representative(
        institution_id=institution_id,
        user_id=data['user_id']
    )
    db.session.add(new_representative)
    db.session.commit()

    return jsonify({
        "id": new_representative.id,
        "institution_id": new_representative.institution_id,
        "user_id": new_representative.user_id
    }), 201

@app.route('/institutions/<institution_id>/representatives', methods=['GET'])
@token_required
@roles_required("INSTITUTION_REP")
def get_representatives(current_user, institution_id):
    representatives = Representative.query.filter_by(institution_id=institution_id).all()
    if not representatives:
        return jsonify({"message": "No representatives found"}), 404

    return jsonify([{
        "id": rep.id,
        "institution_id": rep.institution_id,
        "user_id": rep.user_id
    } for rep in representatives]), 200

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"}), 200

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8002))
    app.run(host="0.0.0.0", port=port)


