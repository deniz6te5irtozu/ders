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
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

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
    school_number: Optional[str] = None
    classroom_id: Optional[str] = None
    tc_no: Optional[str] = None
    birth_date: Optional[str] = None
    parent_name: Optional[str] = None
    parent_occupation: Optional[str] = None
    parent_phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StudentCreate(BaseModel):
    name: str
    school_number: Optional[str] = None
    classroom_id: Optional[str] = None
    tc_no: Optional[str] = None
    birth_date: Optional[str] = None
    parent_name: Optional[str] = None
    parent_occupation: Optional[str] = None
    parent_phone: Optional[str] = None

class StudentUpdate(BaseModel):
    name: Optional[str] = None
    school_number: Optional[str] = None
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
    classroom_id: Optional[str] = None
    evaluation_type: str = "simple"  # "simple" (Yaptı/Yapmadı) or "detailed" (Soru sayısı)
    total_questions: Optional[int] = None  # For detailed evaluation
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkCreate(BaseModel):
    title: str
    description: Optional[str] = None
    homework_date: str
    classroom_id: Optional[str] = None
    evaluation_type: str = "simple"
    total_questions: Optional[int] = None

class HomeworkSubmission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    homework_id: str
    student_id: str
    status: Optional[str] = None  # For simple: "Yaptı", "Yapmadı", "Gelmedi"
    completed_questions: Optional[int] = None  # For detailed evaluation
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HomeworkSubmissionCreate(BaseModel):
    homework_id: str
    student_id: str
    status: Optional[str] = None
    completed_questions: Optional[int] = None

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
        
        # Expected columns: Okul No, Öğrenci Adı, TC No, Doğum Tarihi, Veli Adı, Veli Mesleği, Veli Telefonu
        students = []
        for _, row in df.iterrows():
            student = Student(
                name=str(row.get('Öğrenci Adı', row.get('Ad', ''))),
                school_number=str(row.get('Okul No', '')) if pd.notna(row.get('Okul No')) else None,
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
    
    # Sort by school_number (numerical if possible, otherwise alphabetical)
    def sort_key(student):
        school_num = student.get('school_number', '')
        if school_num and school_num.isdigit():
            return (0, int(school_num))
        return (1, school_num)
    
    students.sort(key=sort_key)
    return students

@api_router.put("/students/{student_id}", response_model=Student)
async def update_student(student_id: str, input: StudentUpdate):
    # Get existing student
    existing = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    # Update only provided fields
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    
    if update_data:
        await db.students.update_one(
            {"id": student_id},
            {"$set": update_data}
        )
    
    # Get updated student
    updated_student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if isinstance(updated_student.get('created_at'), str):
        updated_student['created_at'] = datetime.fromisoformat(updated_student['created_at'])
    
    return updated_student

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
    # Get homework to check classroom
    homework = await db.homeworks.find_one({"id": homework_id}, {"_id": 0})
    if not homework:
        raise HTTPException(status_code=404, detail="Ödev bulunamadı")
    
    # Get students (filtered by classroom if specified)
    query = {}
    if homework.get('classroom_id'):
        query["classroom_id"] = homework['classroom_id']
    students = await db.students.find(query, {"_id": 0}).to_list(1000)
    
    submissions = []
    for student in students:
        submission = await db.homework_submissions.find_one({
            "homework_id": homework_id,
            "student_id": student['id']
        }, {"_id": 0})
        submissions.append({
            "student_id": student['id'],
            "student_name": student['name'],
            "status": submission.get('status') if submission else None,
            "completed_questions": submission.get('completed_questions') if submission else None
        })
    return submissions

# PDF Reports
@api_router.get("/reports/plus-minus")
async def get_plus_minus_report(classroom_id: Optional[str] = None):
    """Generate PDF report for plus/minus scores"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Get scores for each student
        scores_data = []
        for student in students:
            records = await db.plus_minus.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
            total = sum(record['value'] for record in records)
            plus_count = sum(1 for record in records if record['value'] > 0)
            minus_count = sum(1 for record in records if record['value'] < 0)
            scores_data.append([
                student['name'],
                str(plus_count),
                str(minus_count),
                str(total)
            ])
        
        # Create PDF
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        
        # Title
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=colors.HexColor('#0891b2'),
            spaceAfter=30,
            alignment=TA_CENTER
        )
        
        title = Paragraph(f"Arti/Eksi Listesi - {classroom_name}", title_style)
        elements.append(title)
        elements.append(Spacer(1, 0.5*cm))
        
        # Table
        table_data = [['Ogrenci Adi', 'Arti', 'Eksi', 'Toplam']]
        table_data.extend(scores_data)
        
        table = Table(table_data, colWidths=[8*cm, 3*cm, 3*cm, 3*cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0891b2')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        elements.append(table)
        doc.build(elements)
        
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=arti_eksi_{classroom_name}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/grades")
async def get_grades_report(classroom_id: Optional[str] = None):
    """Generate PDF report for grades"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Get grades for each student
        grades_data = []
        for student in students:
            grades = await db.grades.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
            
            # Sort grades
            yazili_grades = [g for g in grades if g['grade_type'] == 'Yazılı']
            perf_grades = [g for g in grades if g['grade_type'] == 'Performans']
            
            y1 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 1), '-')
            y2 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 2), '-')
            y3 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 3), '-')
            p1 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 1), '-')
            p2 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 2), '-')
            p3 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 3), '-')
            
            # Calculate average
            all_grades = yazili_grades + perf_grades
            avg = '-'
            if all_grades:
                total = sum(g['grade_value'] for g in all_grades)
                avg = f"{total / len(all_grades):.2f}"
            
            grades_data.append([
                student['name'],
                str(y1) if y1 != '-' else '-',
                str(y2) if y2 != '-' else '-',
                str(y3) if y3 != '-' else '-',
                str(p1) if p1 != '-' else '-',
                str(p2) if p2 != '-' else '-',
                str(p3) if p3 != '-' else '-',
                avg
            ])
        
        # Create PDF
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(A4))
        elements = []
        
        # Title
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=colors.HexColor('#0891b2'),
            spaceAfter=30,
            alignment=TA_CENTER
        )
        
        title = Paragraph(f"Not Listesi - {classroom_name}", title_style)
        elements.append(title)
        elements.append(Spacer(1, 0.5*cm))
        
        # Table
        table_data = [['Ogrenci', '1.Y', '2.Y', '3.Y', '1.P', '2.P', '3.P', 'Ort.']]
        table_data.extend(grades_data)
        
        table = Table(table_data, colWidths=[6*cm, 2*cm, 2*cm, 2*cm, 2*cm, 2*cm, 2*cm, 2.5*cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0891b2')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        elements.append(table)
        doc.build(elements)
        
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=not_listesi_{classroom_name}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/counseling")
async def get_counseling_report(classroom_id: Optional[str] = None):
    """Generate PDF report for counseling notes by classroom"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Get counseling data for all students
        student_counseling_data = []
        parent_counseling_data = []
        
        for student in students:
            counseling = await db.counseling.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
            
            student_records = [c for c in counseling if c['counseling_type'] == 'Öğrenci']
            parent_records = [c for c in counseling if c['counseling_type'] == 'Veli']
            
            if student_records:
                for record in student_records:
                    student_counseling_data.append([
                        student['name'],
                        record['counseling_date'],
                        Paragraph(record['notes'][:100] + ('...' if len(record['notes']) > 100 else ''), getSampleStyleSheet()['Normal'])
                    ])
            
            if parent_records:
                for record in parent_records:
                    parent_counseling_data.append([
                        student['name'],
                        record['counseling_date'],
                        Paragraph(record['notes'][:100] + ('...' if len(record['notes']) > 100 else ''), getSampleStyleSheet()['Normal'])
                    ])
        
        # Create PDF
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=2*cm, bottomMargin=2*cm)
        elements = []
        
        # Title
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=colors.HexColor('#0891b2'),
            spaceAfter=20,
            alignment=TA_CENTER
        )
        
        title = Paragraph(f"Gorusme Kayitlari - {classroom_name}", title_style)
        elements.append(title)
        elements.append(Spacer(1, 0.5*cm))
        
        # Student Counseling Table
        subtitle_style = ParagraphStyle(
            'SubTitle',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#0891b2'),
            spaceAfter=10
        )
        
        elements.append(Paragraph("Ogrenci Gorusmeleri", subtitle_style))
        elements.append(Spacer(1, 0.3*cm))
        
        if student_counseling_data:
            student_table_data = [['Ogrenci Adi', 'Tarih', 'Notlar']]
            student_table_data.extend(student_counseling_data)
            
            student_table = Table(student_table_data, colWidths=[5*cm, 3*cm, 14*cm])
            student_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0891b2')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('VALIGN', (0, 0), (-1, -1), 'TOP')
            ]))
            elements.append(student_table)
        else:
            elements.append(Paragraph("Ogrenci gorusmesi kaydedilmemis.", styles['Normal']))
        
        elements.append(Spacer(1, 1*cm))
        
        # Parent Counseling Table
        elements.append(Paragraph("Veli Gorusmeleri", subtitle_style))
        elements.append(Spacer(1, 0.3*cm))
        
        if parent_counseling_data:
            parent_table_data = [['Ogrenci Adi', 'Tarih', 'Notlar']]
            parent_table_data.extend(parent_counseling_data)
            
            parent_table = Table(parent_table_data, colWidths=[5*cm, 3*cm, 14*cm])
            parent_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#059669')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 11),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
                ('GRID', (0, 0), (-1, -1), 1, colors.black),
                ('VALIGN', (0, 0), (-1, -1), 'TOP')
            ]))
            elements.append(parent_table)
        else:
            elements.append(Paragraph("Veli gorusmesi kaydedilmemis.", styles['Normal']))
        
        doc.build(elements)
        
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=gorusme_kayitlari_{classroom_name}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/student-detail")
async def get_student_detail_report(student_id: str):
    """Generate PDF report for student counseling notes"""
    try:
        # Get student
        student = await db.students.find_one({"id": student_id}, {"_id": 0})
        if not student:
            raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
        
        # Get counseling records
        counseling = await db.counseling.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
        student_counseling = [c for c in counseling if c['counseling_type'] == 'Öğrenci']
        parent_counseling = [c for c in counseling if c['counseling_type'] == 'Veli']
        
        # Create PDF
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), topMargin=2*cm, bottomMargin=2*cm)
        elements = []
        
        # Title
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=colors.HexColor('#0891b2'),
            spaceAfter=20,
            alignment=TA_CENTER
        )
        
        title = Paragraph(f"Ogrenci Detay Raporu - {student['name']}", title_style)
        elements.append(title)
        elements.append(Spacer(1, 0.3*cm))
        
        # Create two columns for counseling notes
        # Student counseling data
        student_data = [['Tarih', 'Ogrenci Gorusmesi']]
        for record in student_counseling:
            notes_text = record['notes'].replace('\n', '<br/>')
            student_data.append([
                record['counseling_date'],
                Paragraph(notes_text, styles['Normal'])
            ])
        
        # Parent counseling data
        parent_data = [['Tarih', 'Veli Gorusmesi']]
        for record in parent_counseling:
            notes_text = record['notes'].replace('\n', '<br/>')
            parent_data.append([
                record['counseling_date'],
                Paragraph(notes_text, styles['Normal'])
            ])
        
        # Make equal length
        max_len = max(len(student_data), len(parent_data))
        while len(student_data) < max_len:
            student_data.append(['', ''])
        while len(parent_data) < max_len:
            parent_data.append(['', ''])
        
        # Combine data side by side
        combined_data = [['Tarih', 'Ogrenci Gorusmesi', 'Tarih', 'Veli Gorusmesi']]
        for i in range(1, max_len):
            combined_data.append([
                student_data[i][0] if i < len(student_data) else '',
                student_data[i][1] if i < len(student_data) else '',
                parent_data[i][0] if i < len(parent_data) else '',
                parent_data[i][1] if i < len(parent_data) else ''
            ])
        
        table = Table(combined_data, colWidths=[3*cm, 9*cm, 3*cm, 9*cm])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (1, 0), colors.HexColor('#0891b2')),
            ('BACKGROUND', (2, 0), (3, 0), colors.HexColor('#059669')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('VALIGN', (0, 0), (-1, -1), 'TOP')
        ]))
        
        elements.append(table)
        doc.build(elements)
        
        buffer.seek(0)
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=ogrenci_detay_{student['name']}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Excel Reports
@api_router.get("/reports/excel/plus-minus")
async def get_plus_minus_excel(classroom_id: Optional[str] = None):
    """Generate Excel report for plus/minus scores"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum_Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Create workbook
        wb = Workbook()
        ws = wb.active
        ws.title = "Arti-Eksi Listesi"
        
        # Header style
        header_font = Font(bold=True, color="FFFFFF", size=12)
        header_fill = PatternFill(start_color="0891B2", end_color="0891B2", fill_type="solid")
        header_alignment = Alignment(horizontal="center", vertical="center")
        
        # Headers
        headers = ['Ogrenci Adi', 'Arti', 'Eksi', 'Toplam']
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
        
        # Data
        for row_idx, student in enumerate(students, 2):
            records = await db.plus_minus.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
            total = sum(record['value'] for record in records)
            plus_count = sum(1 for record in records if record['value'] > 0)
            minus_count = sum(1 for record in records if record['value'] < 0)
            
            ws.cell(row=row_idx, column=1, value=student['name'])
            ws.cell(row=row_idx, column=2, value=plus_count)
            ws.cell(row=row_idx, column=3, value=minus_count)
            ws.cell(row=row_idx, column=4, value=total)
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 30
        ws.column_dimensions['B'].width = 10
        ws.column_dimensions['C'].width = 10
        ws.column_dimensions['D'].width = 10
        
        # Save to buffer
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=arti_eksi_{classroom_name}.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/excel/grades")
async def get_grades_excel(classroom_id: Optional[str] = None):
    """Generate Excel report for grades"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum_Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Create workbook
        wb = Workbook()
        ws = wb.active
        ws.title = "Not Listesi"
        
        # Header style
        header_font = Font(bold=True, color="FFFFFF", size=12)
        header_fill = PatternFill(start_color="0891B2", end_color="0891B2", fill_type="solid")
        header_alignment = Alignment(horizontal="center", vertical="center")
        
        # Headers
        headers = ['Ogrenci Adi', '1. Yazili', '2. Yazili', '3. Yazili', '1. Perf.', '2. Perf.', '3. Perf.', 'Ortalama']
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
        
        # Data
        for row_idx, student in enumerate(students, 2):
            grades = await db.grades.find({"student_id": student['id']}, {"_id": 0}).to_list(1000)
            
            yazili_grades = [g for g in grades if g['grade_type'] == 'Yazılı']
            perf_grades = [g for g in grades if g['grade_type'] == 'Performans']
            
            y1 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 1), None)
            y2 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 2), None)
            y3 = next((g['grade_value'] for g in yazili_grades if g['grade_number'] == 3), None)
            p1 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 1), None)
            p2 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 2), None)
            p3 = next((g['grade_value'] for g in perf_grades if g['grade_number'] == 3), None)
            
            # Calculate average
            all_grades = yazili_grades + perf_grades
            avg = None
            if all_grades:
                total = sum(g['grade_value'] for g in all_grades)
                avg = round(total / len(all_grades), 2)
            
            ws.cell(row=row_idx, column=1, value=student['name'])
            ws.cell(row=row_idx, column=2, value=y1)
            ws.cell(row=row_idx, column=3, value=y2)
            ws.cell(row=row_idx, column=4, value=y3)
            ws.cell(row=row_idx, column=5, value=p1)
            ws.cell(row=row_idx, column=6, value=p2)
            ws.cell(row=row_idx, column=7, value=p3)
            ws.cell(row=row_idx, column=8, value=avg)
        
        # Adjust column widths
        ws.column_dimensions['A'].width = 25
        for col in ['B', 'C', 'D', 'E', 'F', 'G', 'H']:
            ws.column_dimensions[col].width = 12
        
        # Save to buffer
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=not_listesi_{classroom_name}.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/reports/excel/counseling")
async def get_counseling_excel(classroom_id: Optional[str] = None):
    """Generate Excel report for counseling notes"""
    try:
        # Get students
        query = {"classroom_id": classroom_id} if classroom_id else {}
        students = await db.students.find(query, {"_id": 0}).to_list(1000)
        
        # Get classroom name
        classroom_name = "Tum_Siniflar"
        if classroom_id:
            classroom = await db.classrooms.find_one({"id": classroom_id}, {"_id": 0})
            if classroom:
                classroom_name = classroom['name']
        
        # Create workbook
        wb = Workbook()
        
        # Student Counseling Sheet
        ws1 = wb.active
        ws1.title = "Ogrenci Gorusmeleri"
        
        # Header style
        header_font = Font(bold=True, color="FFFFFF", size=12)
        header_fill_student = PatternFill(start_color="0891B2", end_color="0891B2", fill_type="solid")
        header_alignment = Alignment(horizontal="center", vertical="center")
        
        # Headers for student counseling
        headers = ['Ogrenci Adi', 'Tarih', 'Gorusme Notlari']
        for col, header in enumerate(headers, 1):
            cell = ws1.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill_student
            cell.alignment = header_alignment
        
        # Student counseling data
        row_idx = 2
        for student in students:
            counseling = await db.counseling.find({
                "student_id": student['id'],
                "counseling_type": "Öğrenci"
            }, {"_id": 0}).to_list(1000)
            
            for record in counseling:
                ws1.cell(row=row_idx, column=1, value=student['name'])
                ws1.cell(row=row_idx, column=2, value=record['counseling_date'])
                ws1.cell(row=row_idx, column=3, value=record['notes'])
                row_idx += 1
        
        ws1.column_dimensions['A'].width = 25
        ws1.column_dimensions['B'].width = 15
        ws1.column_dimensions['C'].width = 60
        
        # Parent Counseling Sheet
        ws2 = wb.create_sheet("Veli Gorusmeleri")
        
        header_fill_parent = PatternFill(start_color="059669", end_color="059669", fill_type="solid")
        
        # Headers for parent counseling
        for col, header in enumerate(headers, 1):
            cell = ws2.cell(row=1, column=col, value=header)
            cell.font = header_font
            cell.fill = header_fill_parent
            cell.alignment = header_alignment
        
        # Parent counseling data
        row_idx = 2
        for student in students:
            counseling = await db.counseling.find({
                "student_id": student['id'],
                "counseling_type": "Veli"
            }, {"_id": 0}).to_list(1000)
            
            for record in counseling:
                ws2.cell(row=row_idx, column=1, value=student['name'])
                ws2.cell(row=row_idx, column=2, value=record['counseling_date'])
                ws2.cell(row=row_idx, column=3, value=record['notes'])
                row_idx += 1
        
        ws2.column_dimensions['A'].width = 25
        ws2.column_dimensions['B'].width = 15
        ws2.column_dimensions['C'].width = 60
        
        # Save to buffer
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return StreamingResponse(
            buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=gorusme_kayitlari_{classroom_name}.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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