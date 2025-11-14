from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import openpyxl
from io import BytesIO
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.units import cm
import random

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
class Class(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str  # Sınıf adı (örn: "9")
    section: str  # Şube (örn: "A")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClassCreate(BaseModel):
    name: str
    section: str

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    school_number: str
    full_name: str
    class_name: str
    section: str
    phone: Optional[str] = ""
    parent_name: Optional[str] = ""
    parent_phone: Optional[str] = ""
    parent_job: Optional[str] = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StudentCreate(BaseModel):
    school_number: str
    full_name: str
    class_name: str
    section: str
    phone: Optional[str] = ""
    parent_name: Optional[str] = ""
    parent_phone: Optional[str] = ""
    parent_job: Optional[str] = ""

class StudentUpdate(BaseModel):
    school_number: Optional[str] = None
    full_name: Optional[str] = None
    class_name: Optional[str] = None
    section: Optional[str] = None
    phone: Optional[str] = None
    parent_name: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_job: Optional[str] = None

class Grade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    exam1: Optional[str] = ""
    exam2: Optional[str] = ""
    exam3: Optional[str] = ""
    performance1: Optional[str] = ""
    performance2: Optional[str] = ""
    performance3: Optional[str] = ""
    average: float = 0.0

class GradeUpdate(BaseModel):
    student_id: str
    exam1: Optional[str] = None
    exam2: Optional[str] = None
    exam3: Optional[str] = None
    performance1: Optional[str] = None
    performance2: Optional[str] = None
    performance3: Optional[str] = None

class Homework(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_name: str
    section: str
    title: str
    description: str
    total_questions: Optional[int] = 0
    evaluation_type: str  # "simple" or "detailed"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkCreate(BaseModel):
    class_name: str
    section: str
    title: str
    description: str
    total_questions: Optional[int] = 0
    evaluation_type: str

class HomeworkEvaluation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    homework_id: str
    student_id: str
    status: Optional[str] = ""  # "completed", "partial", "not-done", "absent" for simple
    questions_answered: Optional[int] = 0  # for detailed
    percentage: Optional[float] = 0.0

class HomeworkEvaluationCreate(BaseModel):
    homework_id: str
    student_id: str
    status: Optional[str] = ""
    questions_answered: Optional[int] = 0

class PlusMinus(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    plus: int = 0
    minus: int = 0

class PlusMinusUpdate(BaseModel):
    student_id: str
    plus: int
    minus: int

class Counseling(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    meeting_type: str  # "student" or "parent"
    notes: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CounselingCreate(BaseModel):
    student_id: str
    meeting_type: str
    notes: str

class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "settings"
    font_size: int = 14
    font_family: str = "Inter"
    column_width: int = 150
    custom_columns: List[str] = []

class SettingsUpdate(BaseModel):
    font_size: Optional[int] = None
    font_family: Optional[str] = None
    column_width: Optional[int] = None
    custom_columns: Optional[List[str]] = None

# Helper function to calculate average
def calculate_average(grades: Dict[str, str]) -> float:
    values = []
    for key in ['exam1', 'exam2', 'exam3', 'performance1', 'performance2', 'performance3']:
        val = grades.get(key, '')
        if val and val.lower() not in ['g', 'k', '']:
            try:
                values.append(float(val))
            except:
                pass
        elif val.lower() in ['g', 'k']:
            values.append(0.0)
    
    return sum(values) / len(values) if values else 0.0

# Class endpoints
@api_router.post("/classes", response_model=Class)
async def create_class(input: ClassCreate):
    class_obj = Class(**input.model_dump())
    doc = class_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.classes.insert_one(doc)
    return class_obj

@api_router.get("/classes", response_model=List[Class])
async def get_classes():
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    for c in classes:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return classes

@api_router.delete("/classes/{class_id}")
async def delete_class(class_id: str):
    await db.classes.delete_one({"id": class_id})
    return {"message": "Class deleted"}

# Student endpoints
@api_router.post("/students", response_model=Student)
async def create_student(input: StudentCreate):
    student_obj = Student(**input.model_dump())
    doc = student_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.students.insert_one(doc)
    
    # Initialize grades and plusminus
    grade = Grade(student_id=student_obj.id)
    await db.grades.insert_one(grade.model_dump())
    
    plusminus = PlusMinus(student_id=student_obj.id)
    await db.plusminus.insert_one(plusminus.model_dump())
    
    return student_obj

@api_router.get("/students", response_model=List[Student])
async def get_students(class_name: Optional[str] = None, section: Optional[str] = None):
    query = {}
    if class_name:
        query['class_name'] = class_name
    if section:
        query['section'] = section
    
    students = await db.students.find(query, {"_id": 0}).to_list(1000)
    for s in students:
        if isinstance(s.get('created_at'), str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
    return students

@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(student.get('created_at'), str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    return student

@api_router.put("/students/{student_id}", response_model=Student)
async def update_student(student_id: str, input: StudentUpdate):
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    await db.students.update_one({"id": student_id}, {"$set": update_data})
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if isinstance(student.get('created_at'), str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    return student

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str):
    # Delete student record
    await db.students.delete_one({"id": student_id})
    # Delete all related records
    await db.grades.delete_one({"student_id": student_id})
    await db.plusminus.delete_one({"student_id": student_id})
    await db.homework_evaluation.delete_many({"student_id": student_id})
    await db.counseling.delete_many({"student_id": student_id})
    return {"message": "Student and all related records deleted"}

@api_router.post("/students/import-excel")
async def import_students_from_excel(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        workbook = openpyxl.load_workbook(BytesIO(contents))
        sheet = workbook.active
        
        imported_count = 0
        for row in sheet.iter_rows(min_row=2, values_only=True):
            if not row[0] or not row[1] or not row[2]:
                continue
            
            student_data = {
                "class_name": str(row[0]),
                "school_number": str(row[1]),
                "full_name": str(row[2]),
                "section": str(row[3]) if len(row) > 3 and row[3] else "A",
                "phone": str(row[4]) if len(row) > 4 and row[4] else "",
                "parent_name": str(row[5]) if len(row) > 5 and row[5] else "",
                "parent_phone": str(row[6]) if len(row) > 6 and row[6] else "",
                "parent_job": str(row[7]) if len(row) > 7 and row[7] else "",
            }
            
            student_obj = Student(**student_data)
            doc = student_obj.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.students.insert_one(doc)
            
            # Initialize grades and plusminus
            grade = Grade(student_id=student_obj.id)
            await db.grades.insert_one(grade.model_dump())
            
            plusminus = PlusMinus(student_id=student_obj.id)
            await db.plusminus.insert_one(plusminus.model_dump())
            
            imported_count += 1
        
        return {"message": f"{imported_count} students imported successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error importing file: {str(e)}")

# Grade endpoints
@api_router.get("/grades/{student_id}", response_model=Grade)
async def get_grade(student_id: str):
    grade = await db.grades.find_one({"student_id": student_id}, {"_id": 0})
    if not grade:
        # Create if not exists
        grade = Grade(student_id=student_id)
        await db.grades.insert_one(grade.model_dump())
    return grade

@api_router.get("/grades/class/{class_name}/{section}")
async def get_class_grades(class_name: str, section: str):
    students = await db.students.find({"class_name": class_name, "section": section}, {"_id": 0}).to_list(1000)
    result = []
    for student in students:
        grade = await db.grades.find_one({"student_id": student['id']}, {"_id": 0})
        if not grade:
            grade = Grade(student_id=student['id']).model_dump()
        result.append({
            "student": student,
            "grade": grade
        })
    return result

@api_router.put("/grades", response_model=Grade)
async def update_grade(input: GradeUpdate):
    update_data = {k: v for k, v in input.model_dump().items() if v is not None and k != 'student_id'}
    
    # Calculate average
    grade = await db.grades.find_one({"student_id": input.student_id}, {"_id": 0})
    if grade:
        grade.update(update_data)
    else:
        grade = Grade(student_id=input.student_id).model_dump()
        grade.update(update_data)
    
    average = calculate_average(grade)
    update_data['average'] = average
    
    await db.grades.update_one(
        {"student_id": input.student_id},
        {"$set": update_data},
        upsert=True
    )
    
    grade = await db.grades.find_one({"student_id": input.student_id}, {"_id": 0})
    return grade

# Homework endpoints
@api_router.post("/homework", response_model=Homework)
async def create_homework(input: HomeworkCreate):
    homework_obj = Homework(**input.model_dump())
    doc = homework_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.homework.insert_one(doc)
    return homework_obj

@api_router.get("/homework", response_model=List[Homework])
async def get_homework(class_name: Optional[str] = None, section: Optional[str] = None):
    query = {}
    if class_name:
        query['class_name'] = class_name
    if section:
        query['section'] = section
    
    homework_list = await db.homework.find(query, {"_id": 0}).to_list(1000)
    for hw in homework_list:
        if isinstance(hw.get('created_at'), str):
            hw['created_at'] = datetime.fromisoformat(hw['created_at'])
    return homework_list

@api_router.post("/homework-evaluation", response_model=HomeworkEvaluation)
async def create_homework_evaluation(input: HomeworkEvaluationCreate):
    # Get homework to calculate percentage
    homework = await db.homework.find_one({"id": input.homework_id}, {"_id": 0})
    
    eval_obj = HomeworkEvaluation(**input.model_dump())
    
    if homework and homework.get('evaluation_type') == 'detailed' and homework.get('total_questions', 0) > 0:
        eval_obj.percentage = (input.questions_answered / homework['total_questions']) * 100
    
    # Update or insert
    await db.homework_evaluation.update_one(
        {"homework_id": input.homework_id, "student_id": input.student_id},
        {"$set": eval_obj.model_dump()},
        upsert=True
    )
    
    return eval_obj

@api_router.get("/homework-evaluation/{homework_id}")
async def get_homework_evaluations(homework_id: str):
    evaluations = await db.homework_evaluation.find({"homework_id": homework_id}, {"_id": 0}).to_list(1000)
    return evaluations

# PlusMinus endpoints
@api_router.get("/plusminus/{student_id}", response_model=PlusMinus)
async def get_plusminus(student_id: str):
    pm = await db.plusminus.find_one({"student_id": student_id}, {"_id": 0})
    if not pm:
        pm = PlusMinus(student_id=student_id)
        await db.plusminus.insert_one(pm.model_dump())
    return pm

@api_router.get("/plusminus/class/{class_name}/{section}")
async def get_class_plusminus(class_name: str, section: str):
    students = await db.students.find({"class_name": class_name, "section": section}, {"_id": 0}).to_list(1000)
    result = []
    for student in students:
        pm = await db.plusminus.find_one({"student_id": student['id']}, {"_id": 0})
        if not pm:
            pm = PlusMinus(student_id=student['id']).model_dump()
        result.append({
            "student": student,
            "plusminus": pm
        })
    return result

@api_router.put("/plusminus", response_model=PlusMinus)
async def update_plusminus(input: PlusMinusUpdate):
    await db.plusminus.update_one(
        {"student_id": input.student_id},
        {"$set": {"plus": input.plus, "minus": input.minus}},
        upsert=True
    )
    pm = await db.plusminus.find_one({"student_id": input.student_id}, {"_id": 0})
    return pm

@api_router.get("/random-student/{class_name}/{section}")
async def get_random_student(class_name: str, section: str):
    students = await db.students.find({"class_name": class_name, "section": section}, {"_id": 0}).to_list(1000)
    if not students:
        raise HTTPException(status_code=404, detail="No students found")
    return random.choice(students)

# Counseling endpoints
@api_router.post("/counseling", response_model=Counseling)
async def create_counseling(input: CounselingCreate):
    counseling_obj = Counseling(**input.model_dump())
    doc = counseling_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.counseling.insert_one(doc)
    return counseling_obj

@api_router.get("/counseling/{student_id}", response_model=List[Counseling])
async def get_counseling(student_id: str):
    counseling_list = await db.counseling.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    for c in counseling_list:
        if isinstance(c.get('created_at'), str):
            c['created_at'] = datetime.fromisoformat(c['created_at'])
    return counseling_list

# Settings endpoints
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    settings = await db.settings.find_one({"id": "settings"}, {"_id": 0})
    if not settings:
        settings = Settings()
        await db.settings.insert_one(settings.model_dump())
    return settings

@api_router.put("/settings", response_model=Settings)
async def update_settings(input: SettingsUpdate):
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    await db.settings.update_one(
        {"id": "settings"},
        {"$set": update_data},
        upsert=True
    )
    settings = await db.settings.find_one({"id": "settings"}, {"_id": 0})
    return settings

# Export endpoints
@api_router.post("/export/student-data")
async def export_student_data(student_id: str):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    grade = await db.grades.find_one({"student_id": student_id}, {"_id": 0})
    pm = await db.plusminus.find_one({"student_id": student_id}, {"_id": 0})
    homework_evals = await db.homework_evaluation.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    counseling = await db.counseling.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    
    return {
        "student": student,
        "grade": grade,
        "plusminus": pm,
        "homework_evaluations": homework_evals,
        "counseling": counseling
    }

@api_router.post("/export/class-data")
async def export_class_data(class_name: str, section: str):
    students = await db.students.find({"class_name": class_name, "section": section}, {"_id": 0}).to_list(1000)
    
    result = []
    for student in students:
        grade = await db.grades.find_one({"student_id": student['id']}, {"_id": 0})
        pm = await db.plusminus.find_one({"student_id": student['id']}, {"_id": 0})
        result.append({
            "student": student,
            "grade": grade,
            "plusminus": pm
        })
    
    return result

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