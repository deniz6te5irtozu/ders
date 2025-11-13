from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone
import pandas as pd
import io
import random
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_CENTER, TA_LEFT

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class Classroom(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClassroomCreate(BaseModel):
    name: str

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    classroom_id: Optional[str] = None
    tc_no: Optional[str] = None
    birth_date: Optional[str] = None
    parent_name: Optional[str] = None
    parent_occupation: Optional[str] = None
    parent_phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StudentCreate(BaseModel):
    name: str
    classroom_id: Optional[str] = None
    tc_no: Optional[str] = None
    birth_date: Optional[str] = None
    parent_name: Optional[str] = None
    parent_occupation: Optional[str] = None
    parent_phone: Optional[str] = None

class PlusMinus(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    value: int  # +1 or -1
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlusMinusCreate(BaseModel):
    student_id: str
    value: int

class Grade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    grade_type: str  # "Yazılı" or "Performans"
    grade_number: int  # 1, 2, or 3
    grade_value: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GradeCreate(BaseModel):
    student_id: str
    grade_type: str
    grade_number: int
    grade_value: float

class Counseling(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    counseling_type: str  # "Öğrenci" or "Veli"
    counseling_date: str
    notes: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CounselingCreate(BaseModel):
    student_id: str
    counseling_type: str
    counseling_date: str
    notes: str

class Homework(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: Optional[str] = None
    homework_date: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkCreate(BaseModel):
    title: str
    description: Optional[str] = None
    homework_date: str

class HomeworkSubmission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    homework_id: str
    student_id: str
    status: str  # "Tam Yaptı", "Yarım Yaptı", "Yapmadı", "Gelmedi"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkSubmissionCreate(BaseModel):
    homework_id: str
    student_id: str
    status: str

# Routes
@api_router.get("/")
async def root():
    return {"message": "Ders Takip Programı API"}

# Classrooms
@api_router.post("/classrooms", response_model=Classroom)
async def create_classroom(input: ClassroomCreate):
    classroom = Classroom(**input.model_dump())
    doc = classroom.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.classrooms.insert_one(doc)
    return classroom

@api_router.get("/classrooms", response_model=List[Classroom])
async def get_classrooms():
    classrooms = await db.classrooms.find({}, {"_id": 0}).to_list(1000)
    for classroom in classrooms:
        if isinstance(classroom.get('created_at'), str):
            classroom['created_at'] = datetime.fromisoformat(classroom['created_at'])
    return classrooms

# Students
@api_router.post("/students", response_model=Student)
async def create_student(input: StudentCreate):
    student = Student(**input.model_dump())
    doc = student.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.students.insert_one(doc)
    return student

@api_router.post("/students/upload")
async def upload_students(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
        
        # Expected columns: Öğrenci Adı, TC No, Doğum Tarihi, Veli Adı, Veli Mesleği, Veli Telefonu
        students = []
        for _, row in df.iterrows():
            student = Student(
                name=str(row.get('Öğrenci Adı', row.get('Ad', ''))),
                tc_no=str(row.get('TC No', '')) if pd.notna(row.get('TC No')) else None,
                birth_date=str(row.get('Doğum Tarihi', '')) if pd.notna(row.get('Doğum Tarihi')) else None,
                parent_name=str(row.get('Veli Adı', '')) if pd.notna(row.get('Veli Adı')) else None,
                parent_occupation=str(row.get('Veli Mesleği', '')) if pd.notna(row.get('Veli Mesleği')) else None,
                parent_phone=str(row.get('Veli Telefonu', '')) if pd.notna(row.get('Veli Telefonu')) else None
            )
            doc = student.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.students.insert_one(doc)
            students.append(student)
        
        return {"message": f"{len(students)} öğrenci başarıyla yüklendi", "count": len(students)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Excel dosyası işlenirken hata: {str(e)}")

@api_router.get("/students")
async def get_students(classroom_id: Optional[str] = None):
    query = {}
    if classroom_id:
        query["classroom_id"] = classroom_id
    
    students = await db.students.find(query, {"_id": 0}).to_list(1000)
    for student in students:
        if isinstance(student.get('created_at'), str):
            student['created_at'] = datetime.fromisoformat(student['created_at'])
    return students

@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    if isinstance(student.get('created_at'), str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    return student

@api_router.get("/students/random/pick")
async def get_random_student():
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    if not students:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    return random.choice(students)

# Plus/Minus
@api_router.post("/plus-minus", response_model=PlusMinus)
async def create_plus_minus(input: PlusMinusCreate):
    pm = PlusMinus(**input.model_dump())
    doc = pm.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.plus_minus.insert_one(doc)
    return pm

@api_router.get("/plus-minus/{student_id}")
async def get_student_score(student_id: str):
    records = await db.plus_minus.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    total = sum(record['value'] for record in records)
    plus_count = sum(1 for record in records if record['value'] > 0)
    minus_count = sum(1 for record in records if record['value'] < 0)
    return {
        "student_id": student_id,
        "total": total,
        "plus_count": plus_count,
        "minus_count": minus_count
    }

@api_router.get("/plus-minus")
async def get_all_scores():
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    scores = []
    for student in students:
        records = await db.plus_minus.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
        total = sum(record['value'] for record in records)
        plus_count = sum(1 for record in records if record['value'] > 0)
        minus_count = sum(1 for record in records if record['value'] < 0)
        scores.append({
            "student_id": student['id'],
            "student_name": student['name'],
            "total": total,
            "plus_count": plus_count,
            "minus_count": minus_count
        })
    return scores

# Grades
@api_router.post("/grades", response_model=Grade)
async def create_grade(input: GradeCreate):
    # Check if grade already exists for this student, type and number
    existing = await db.grades.find_one({
        "student_id": input.student_id,
        "grade_type": input.grade_type,
        "grade_number": input.grade_number
    })
    
    if existing:
        # Update existing grade
        await db.grades.update_one(
            {"student_id": input.student_id, "grade_type": input.grade_type, "grade_number": input.grade_number},
            {"$set": {"grade_value": input.grade_value}}
        )
        existing['grade_value'] = input.grade_value
        if isinstance(existing.get('created_at'), str):
            existing['created_at'] = datetime.fromisoformat(existing['created_at'])
        return existing
    else:
        # Create new grade
        grade = Grade(**input.model_dump())
        doc = grade.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.grades.insert_one(doc)
        return grade

@api_router.get("/grades/{student_id}", response_model=List[Grade])
async def get_student_grades(student_id: str):
    grades = await db.grades.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    for grade in grades:
        if isinstance(grade.get('created_at'), str):
            grade['created_at'] = datetime.fromisoformat(grade['created_at'])
    return grades

@api_router.get("/grades")
async def get_all_grades():
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    all_grades = []
    for student in students:
        grades = await db.grades.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
        for grade in grades:
            if isinstance(grade.get('created_at'), str):
                grade['created_at'] = datetime.fromisoformat(grade['created_at'])
        all_grades.append({
            "student_id": student['id'],
            "student_name": student['name'],
            "grades": grades
        })
    return all_grades

# Counseling
@api_router.post("/counseling", response_model=Counseling)
async def create_counseling(input: CounselingCreate):
    counseling = Counseling(**input.model_dump())
    doc = counseling.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.counseling.insert_one(doc)
    return counseling

@api_router.get("/counseling/{student_id}", response_model=List[Counseling])
async def get_student_counseling(student_id: str):
    counseling = await db.counseling.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    for c in counseling:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return counseling

@api_router.get("/counseling")
async def get_all_counseling():
    counseling = await db.counseling.find({}, {"_id": 0}).to_list(1000)
    for c in counseling:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return counseling

# Homeworks
@api_router.post("/homeworks", response_model=Homework)
async def create_homework(input: HomeworkCreate):
    homework = Homework(**input.model_dump())
    doc = homework.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.homeworks.insert_one(doc)
    return homework

@api_router.get("/homeworks", response_model=List[Homework])
async def get_homeworks():
    homeworks = await db.homeworks.find({}, {"_id": 0}).to_list(1000)
    for hw in homeworks:
        if isinstance(hw.get('created_at'), str):
            hw['created_at'] = datetime.fromisoformat(hw['created_at'])
    return homeworks

# Homework Submissions
@api_router.post("/homework-submissions", response_model=HomeworkSubmission)
async def create_homework_submission(input: HomeworkSubmissionCreate):
    # Check if submission already exists
    existing = await db.homework_submissions.find_one({
        "homework_id": input.homework_id,
        "student_id": input.student_id
    })
    
    if existing:
        # Update existing submission
        await db.homework_submissions.update_one(
            {"homework_id": input.homework_id, "student_id": input.student_id},
            {"$set": {"status": input.status}}
        )
        existing['status'] = input.status
        if isinstance(existing.get('created_at'), str):
            existing['created_at'] = datetime.fromisoformat(existing['created_at'])
        return existing
    else:
        # Create new submission
        submission = HomeworkSubmission(**input.model_dump())
        doc = submission.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.homework_submissions.insert_one(doc)
        return submission

@api_router.get("/homework-submissions/{homework_id}")
async def get_homework_submissions(homework_id: str):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    submissions = []
    for student in students:
        submission = await db.homework_submissions.find_one({
            "homework_id": homework_id,
            "student_id": student['id']
        }, {"_id": 0})
        submissions.append({
            "student_id": student['id'],
            "student_name": student['name'],
            "status": submission['status'] if submission else None
        })
    return submissions

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()