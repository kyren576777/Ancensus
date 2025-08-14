"""
Comprehensive test suite for Ancensus ML Services
Tests all AI/ML endpoints and functionality
"""

import requests
import json
import time
import os
from typing import Dict, Any
import base64

class MLServiceTester:
    """
    Test suite for ML services
    """
    
    def __init__(self, base_url: str = "http://localhost:5000"):
        self.base_url = base_url
        self.test_results = []
        self.passed_tests = 0
        self.failed_tests = 0
    
    def log_test(self, test_name: str, success: bool, details: str = ""):
        """Log test result"""
        result = {
            'test_name': test_name,
            'success': success,
            'details': details,
            'timestamp': time.time()
        }
        self.test_results.append(result)
        
        if success:
            self.passed_tests += 1
            print(f"✅ PASS: {test_name}")
        else:
            self.failed_tests += 1
            print(f"❌ FAIL: {test_name} - {details}")
    
    def test_health_check(self):
        """Test ML service health check"""
        try:
            response = requests.get(f"{self.base_url}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data.get('status') == 'healthy':
                    self.log_test("Health Check", True, f"Service healthy: {data.get('service')}")
                else:
                    self.log_test("Health Check", False, f"Unhealthy status: {data}")
            else:
                self.log_test("Health Check", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Health Check", False, f"Connection error: {str(e)}")
    
    def test_ancestry_prediction(self):
        """Test ancestry prediction endpoint"""
        test_data = {
            "dna_markers": ["R1a1a", "J2a", "L1", "H1"],
            "names": ["Rajesh Sharma", "Priya Patel"],
            "locations": ["Mumbai", "Gujarat", "Delhi"],
            "historical_records": [
                {
                    "occupation": "farmer",
                    "language": "Hindi",
                    "region": "North India"
                }
            ]
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/ancestry/predict",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'prediction' in data:
                    prediction = data['prediction']
                    if 'primary_ancestry' in prediction and 'confidence' in prediction:
                        self.log_test("Ancestry Prediction", True, 
                                    f"Primary: {prediction['primary_ancestry']}, "
                                    f"Confidence: {prediction['confidence']}")
                    else:
                        self.log_test("Ancestry Prediction", False, "Missing prediction fields")
                else:
                    self.log_test("Ancestry Prediction", False, f"Invalid response: {data}")
            else:
                self.log_test("Ancestry Prediction", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Ancestry Prediction", False, f"Error: {str(e)}")
    
    def test_dna_analysis(self):
        """Test DNA analysis endpoint"""
        test_data = {
            "dna_sequence": "ATCGATCGATCGATCG" * 100,  # Mock DNA sequence
            "analysis_type": "full"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/dna/analyze",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'analysis' in data:
                    analysis = data['analysis']
                    if 'ethnicity' in analysis or 'health_traits' in analysis:
                        self.log_test("DNA Analysis", True, 
                                    f"Analysis type: {data.get('analysis_type')}")
                    else:
                        self.log_test("DNA Analysis", False, "Missing analysis fields")
                else:
                    self.log_test("DNA Analysis", False, f"Invalid response: {data}")
            else:
                self.log_test("DNA Analysis", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("DNA Analysis", False, f"Error: {str(e)}")
    
    def test_dna_matching(self):
        """Test DNA matching endpoint"""
        test_data = {
            "user_dna": "ATCGATCGATCGATCG" * 100,
            "match_threshold": 0.1
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/dna/match",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'matches' in data:
                    matches = data['matches']
                    self.log_test("DNA Matching", True, 
                                f"Found {len(matches)} matches")
                else:
                    self.log_test("DNA Matching", False, f"Invalid response: {data}")
            else:
                self.log_test("DNA Matching", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("DNA Matching", False, f"Error: {str(e)}")
    
    def test_nlp_document_processing(self):
        """Test NLP document processing"""
        test_data = {
            "text": "Name: Rajesh Kumar Sharma, Age: 45, Occupation: Teacher, "
                   "Father: Ram Sharma, Mother: Sita Devi, Born: 15/08/1978, "
                   "Place: Delhi, India",
            "language": "english",
            "document_type": "census"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/nlp/process-document",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'processed_data' in data:
                    processed = data['processed_data']
                    if 'entities' in processed and 'relationships' in processed:
                        self.log_test("NLP Document Processing", True, 
                                    f"Entities: {len(processed.get('entities', []))}")
                    else:
                        self.log_test("NLP Document Processing", False, 
                                    "Missing processed data fields")
                else:
                    self.log_test("NLP Document Processing", False, f"Invalid response: {data}")
            else:
                self.log_test("NLP Document Processing", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("NLP Document Processing", False, f"Error: {str(e)}")
    
    def test_name_analysis(self):
        """Test name analysis endpoint"""
        test_data = {
            "names": ["Rajesh Sharma", "Priya Patel", "Amit Singh"],
            "analysis_type": "full"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/names/analyze",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'analyses' in data:
                    analyses = data['analyses']
                    if len(analyses) > 0 and 'origin' in analyses[0]:
                        self.log_test("Name Analysis", True, 
                                    f"Analyzed {len(analyses)} names")
                    else:
                        self.log_test("Name Analysis", False, "Missing analysis data")
                else:
                    self.log_test("Name Analysis", False, f"Invalid response: {data}")
            else:
                self.log_test("Name Analysis", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Name Analysis", False, f"Error: {str(e)}")
    
    def test_location_analysis(self):
        """Test location analysis endpoint"""
        test_data = {
            "locations": ["Mumbai", "Delhi", "Chennai", "Kolkata"],
            "time_period": "1900-2000"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/locations/analyze",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'location_analysis' in data:
                    analysis = data['location_analysis']
                    if 'migration_patterns' in analysis:
                        self.log_test("Location Analysis", True, 
                                    f"Analyzed {len(test_data['locations'])} locations")
                    else:
                        self.log_test("Location Analysis", False, "Missing analysis data")
                else:
                    self.log_test("Location Analysis", False, f"Invalid response: {data}")
            else:
                self.log_test("Location Analysis", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Location Analysis", False, f"Error: {str(e)}")
    
    def test_relationship_recommendation(self):
        """Test relationship recommendation endpoint"""
        test_data = {
            "person_data": {
                "name": "Rajesh Sharma",
                "birth_date": "1978-08-15",
                "locations": ["Delhi", "Mumbai"],
                "occupation": "Teacher"
            },
            "family_tree_data": {
                "persons": [
                    {"id": 1, "name": "Ram Sharma", "birth_date": "1950-01-01"},
                    {"id": 2, "name": "Sita Sharma", "birth_date": "1955-05-15"}
                ],
                "relationships": []
            },
            "dna_data": {
                "dna_sequence": "ATCGATCG" * 50
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/relationships/recommend",
                json=test_data,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'recommendations' in data:
                    recommendations = data['recommendations']
                    self.log_test("Relationship Recommendation", True, 
                                f"Generated {len(recommendations)} recommendations")
                else:
                    self.log_test("Relationship Recommendation", False, 
                                f"Invalid response: {data}")
            else:
                self.log_test("Relationship Recommendation", False, f"HTTP {response.status_code}")
        except Exception as e:
            self.log_test("Relationship Recommendation", False, f"Error: {str(e)}")
    
    def test_error_handling(self):
        """Test error handling with invalid data"""
        # Test with empty data
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/ancestry/predict",
                json={},
                timeout=10
            )
            
            if response.status_code == 400:
                self.log_test("Error Handling - Empty Data", True, "Correctly rejected empty data")
            else:
                self.log_test("Error Handling - Empty Data", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("Error Handling - Empty Data", False, f"Error: {str(e)}")
        
        # Test with invalid endpoint
        try:
            response = requests.get(f"{self.base_url}/api/ml/invalid-endpoint", timeout=10)
            if response.status_code == 404:
                self.log_test("Error Handling - Invalid Endpoint", True, 
                            "Correctly returned 404 for invalid endpoint")
            else:
                self.log_test("Error Handling - Invalid Endpoint", False, 
                            f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_test("Error Handling - Invalid Endpoint", False, f"Error: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting ML Services Test Suite")
        print("=" * 50)
        
        # Core functionality tests
        self.test_health_check()
        self.test_ancestry_prediction()
        self.test_dna_analysis()
        self.test_dna_matching()
        self.test_nlp_document_processing()
        self.test_name_analysis()
        self.test_location_analysis()
        self.test_relationship_recommendation()
        
        # Error handling tests
        self.test_error_handling()
        
        # Print summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"✅ Passed: {self.passed_tests}")
        print(f"❌ Failed: {self.failed_tests}")
        print(f"📈 Success Rate: {(self.passed_tests / (self.passed_tests + self.failed_tests) * 100):.1f}%")
        
        return self.test_results

def main():
    """Main test execution"""
    print("Ancensus ML Services - Comprehensive Test Suite")
    print("Testing Phase 3: AI/ML Implementation")
    
    # Check if ML service is running
    tester = MLServiceTester()
    
    try:
        # Run all tests
        results = tester.run_all_tests()
        
        # Save results to file
        with open('ml_test_results.json', 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n📄 Test results saved to: ml_test_results.json")
        
        # Return success if more than 70% tests pass
        success_rate = tester.passed_tests / (tester.passed_tests + tester.failed_tests)
        return success_rate >= 0.7
        
    except Exception as e:
        print(f"❌ Test suite failed to run: {str(e)}")
        return False

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
