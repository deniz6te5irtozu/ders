import requests
import sys
from datetime import datetime
import json

class CourseTrackingAPITester:
    def __init__(self, base_url="https://grademaster-14.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, params=params)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json() if response.text else {}
                except:
                    response_data = {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {response.text[:200]}")
                response_data = {}

            self.test_results.append({
                'name': name,
                'success': success,
                'status_code': response.status_code,
                'expected_status': expected_status
            })

            return success, response_data

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.test_results.append({
                'name': name,
                'success': False,
                'error': str(e)
            })
            return False, {}

    def test_class_operations(self):
        """Test class CRUD operations"""
        print("\n=== Testing Class Operations ===")
        
        # Create class
        class_data = {"name": "9", "section": "A"}
        success, class_obj = self.run_test(
            "Create Class",
            "POST",
            "classes",
            200,
            data=class_data
        )
        
        if not success:
            return False
            
        class_id = class_obj.get('id')
        
        # Get classes
        success, _ = self.run_test(
            "Get Classes",
            "GET",
            "classes",
            200
        )
        
        # Delete class (cleanup)
        if class_id:
            self.run_test(
                "Delete Class",
                "DELETE",
                f"classes/{class_id}",
                200
            )
        
        return success

    def test_student_operations(self):
        """Test student CRUD operations"""
        print("\n=== Testing Student Operations ===")
        
        # Create student
        student_data = {
            "school_number": "12345",
            "full_name": "Test Öğrenci",
            "class_name": "9",
            "section": "A",
            "phone": "555-1234",
            "parent_name": "Test Veli",
            "parent_phone": "555-5678",
            "parent_job": "Mühendis"
        }
        
        success, student_obj = self.run_test(
            "Create Student",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if not success:
            return False
            
        student_id = student_obj.get('id')
        
        # Get students
        success, _ = self.run_test(
            "Get Students",
            "GET",
            "students",
            200
        )
        
        # Get specific student
        if student_id:
            success, _ = self.run_test(
                "Get Student by ID",
                "GET",
                f"students/{student_id}",
                200
            )
            
            # Update student
            update_data = {"full_name": "Updated Test Öğrenci"}
            success, _ = self.run_test(
                "Update Student",
                "PUT",
                f"students/{student_id}",
                200,
                data=update_data
            )
            
            # Delete student (cleanup)
            self.run_test(
                "Delete Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

    def test_grade_operations(self):
        """Test grade operations"""
        print("\n=== Testing Grade Operations ===")
        
        # Create a student first for grade testing
        student_data = {
            "school_number": "54321",
            "full_name": "Grade Test Öğrenci",
            "class_name": "10",
            "section": "B"
        }
        
        success, student_obj = self.run_test(
            "Create Student for Grades",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if not success:
            return False
            
        student_id = student_obj.get('id')
        
        # Get grade (should be created automatically)
        success, _ = self.run_test(
            "Get Student Grade",
            "GET",
            f"grades/{student_id}",
            200
        )
        
        # Update grade with test values including 'g' and 'k'
        grade_data = {
            "student_id": student_id,
            "exam1": "85",
            "exam2": "g",  # Should be treated as 0
            "exam3": "90",
            "performance1": "k",  # Should be treated as 0
            "performance2": "75",
            "performance3": "80"
        }
        
        success, grade_result = self.run_test(
            "Update Grade with g/k values",
            "PUT",
            "grades",
            200,
            data=grade_data
        )
        
        # Check if average is calculated correctly
        if success and grade_result:
            expected_avg = (85 + 0 + 90 + 0 + 75 + 80) / 6  # 55.0
            actual_avg = grade_result.get('average', 0)
            print(f"Expected average: {expected_avg}, Actual: {actual_avg}")
        
        # Get class grades
        success, _ = self.run_test(
            "Get Class Grades",
            "GET",
            f"grades/class/10/B",
            200
        )
        
        # Cleanup
        if student_id:
            self.run_test(
                "Delete Grade Test Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

    def test_homework_operations(self):
        """Test homework operations"""
        print("\n=== Testing Homework Operations ===")
        
        # Create homework
        homework_data = {
            "class_name": "9",
            "section": "A",
            "title": "Test Ödevi",
            "description": "Test açıklaması",
            "total_questions": 10,
            "evaluation_type": "detailed"
        }
        
        success, homework_obj = self.run_test(
            "Create Homework",
            "POST",
            "homework",
            200,
            data=homework_data
        )
        
        if not success:
            return False
            
        homework_id = homework_obj.get('id')
        
        # Get homework
        success, _ = self.run_test(
            "Get Homework",
            "GET",
            "homework",
            200
        )
        
        # Create student for evaluation
        student_data = {
            "school_number": "11111",
            "full_name": "Homework Test Öğrenci",
            "class_name": "9",
            "section": "A"
        }
        
        success, student_obj = self.run_test(
            "Create Student for Homework",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        student_id = student_obj.get('id')
        
        # Create homework evaluation
        if homework_id and student_id:
            eval_data = {
                "homework_id": homework_id,
                "student_id": student_id,
                "questions_answered": 8
            }
            
            success, _ = self.run_test(
                "Create Homework Evaluation",
                "POST",
                "homework-evaluation",
                200,
                data=eval_data
            )
            
            # Get homework evaluations
            success, _ = self.run_test(
                "Get Homework Evaluations",
                "GET",
                f"homework-evaluation/{homework_id}",
                200
            )
        
        # Cleanup
        if student_id:
            self.run_test(
                "Delete Homework Test Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

    def test_plusminus_operations(self):
        """Test plus/minus operations"""
        print("\n=== Testing Plus/Minus Operations ===")
        
        # Create student for plus/minus testing
        student_data = {
            "school_number": "22222",
            "full_name": "PlusMinus Test Öğrenci",
            "class_name": "8",
            "section": "C"
        }
        
        success, student_obj = self.run_test(
            "Create Student for PlusMinus",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if not success:
            return False
            
        student_id = student_obj.get('id')
        
        # Get plus/minus (should be created automatically)
        success, _ = self.run_test(
            "Get Student PlusMinus",
            "GET",
            f"plusminus/{student_id}",
            200
        )
        
        # Update plus/minus
        pm_data = {
            "student_id": student_id,
            "plus": 5,
            "minus": 2
        }
        
        success, _ = self.run_test(
            "Update PlusMinus",
            "PUT",
            "plusminus",
            200,
            data=pm_data
        )
        
        # Get class plus/minus
        success, _ = self.run_test(
            "Get Class PlusMinus",
            "GET",
            f"plusminus/class/8/C",
            200
        )
        
        # Test random student selection
        success, _ = self.run_test(
            "Get Random Student",
            "GET",
            f"random-student/8/C",
            200
        )
        
        # Cleanup
        if student_id:
            self.run_test(
                "Delete PlusMinus Test Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

    def test_counseling_operations(self):
        """Test counseling operations"""
        print("\n=== Testing Counseling Operations ===")
        
        # Create student for counseling
        student_data = {
            "school_number": "33333",
            "full_name": "Counseling Test Öğrenci",
            "class_name": "11",
            "section": "A"
        }
        
        success, student_obj = self.run_test(
            "Create Student for Counseling",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if not success:
            return False
            
        student_id = student_obj.get('id')
        
        # Create counseling record
        counseling_data = {
            "student_id": student_id,
            "meeting_type": "student",
            "notes": "Test görüşme notları"
        }
        
        success, _ = self.run_test(
            "Create Counseling Record",
            "POST",
            "counseling",
            200,
            data=counseling_data
        )
        
        # Get counseling records
        success, _ = self.run_test(
            "Get Counseling Records",
            "GET",
            f"counseling/{student_id}",
            200
        )
        
        # Cleanup
        if student_id:
            self.run_test(
                "Delete Counseling Test Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

    def test_settings_operations(self):
        """Test settings operations"""
        print("\n=== Testing Settings Operations ===")
        
        # Get settings
        success, settings = self.run_test(
            "Get Settings",
            "GET",
            "settings",
            200
        )
        
        if not success:
            return False
        
        # Update settings
        settings_data = {
            "font_size": 16,
            "font_family": "Arial",
            "column_width": 200,
            "custom_columns": ["Test Sütun"]
        }
        
        success, _ = self.run_test(
            "Update Settings",
            "PUT",
            "settings",
            200,
            data=settings_data
        )
        
        return success

    def test_export_operations(self):
        """Test export operations"""
        print("\n=== Testing Export Operations ===")
        
        # Create student for export testing
        student_data = {
            "school_number": "44444",
            "full_name": "Export Test Öğrenci",
            "class_name": "12",
            "section": "A"
        }
        
        success, student_obj = self.run_test(
            "Create Student for Export",
            "POST",
            "students",
            200,
            data=student_data
        )
        
        if not success:
            return False
            
        student_id = student_obj.get('id')
        
        # Test student data export
        success, _ = self.run_test(
            "Export Student Data",
            "POST",
            f"export/student-data?student_id={student_id}",
            200
        )
        
        # Test class data export
        success, _ = self.run_test(
            "Export Class Data",
            "POST",
            f"export/class-data?class_name=12&section=A",
            200
        )
        
        # Cleanup
        if student_id:
            self.run_test(
                "Delete Export Test Student",
                "DELETE",
                f"students/{student_id}",
                200
            )
        
        return success

def main():
    print("🚀 Starting Course Tracking API Tests...")
    tester = CourseTrackingAPITester()
    
    # Run all test suites
    test_suites = [
        tester.test_class_operations,
        tester.test_student_operations,
        tester.test_grade_operations,
        tester.test_homework_operations,
        tester.test_plusminus_operations,
        tester.test_counseling_operations,
        tester.test_settings_operations,
        tester.test_export_operations
    ]
    
    all_passed = True
    for test_suite in test_suites:
        try:
            result = test_suite()
            if not result:
                all_passed = False
        except Exception as e:
            print(f"❌ Test suite failed with error: {str(e)}")
            all_passed = False
    
    # Print final results
    print(f"\n📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    # Print failed tests
    failed_tests = [t for t in tester.test_results if not t['success']]
    if failed_tests:
        print("\n❌ Failed Tests:")
        for test in failed_tests:
            error_msg = test.get('error', f"Status {test.get('status_code')} != {test.get('expected_status')}")
            print(f"  - {test['name']}: {error_msg}")
    
    return 0 if all_passed else 1

if __name__ == "__main__":
    sys.exit(main())