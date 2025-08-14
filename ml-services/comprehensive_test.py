"""
Comprehensive test suite for all ML service endpoints and edge cases
"""

import requests
import json
import time
import base64
from io import BytesIO
from PIL import Image
import numpy as np

class ComprehensiveMLTester:
    """
    Comprehensive ML service testing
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
            if details:
                print(f"   📝 {details}")
        else:
            self.failed_tests += 1
            print(f"❌ FAIL: {test_name}")
            if details:
                print(f"   ⚠️  {details}")
    
    def test_all_remaining_endpoints(self):
        """Test all remaining ML endpoints"""
        print("🧪 Testing All Remaining ML Endpoints")
        print("=" * 50)
        
        # Test DNA Matching
        self.test_dna_matching()
        
        # Test Name Analysis
        self.test_name_analysis()
        
        # Test Location Analysis
        self.test_location_analysis()
        
        # Test Relationship Recommendations
        self.test_relationship_recommendations()
        
        # Test OCR (without actual image for now)
        self.test_ocr_endpoint()
    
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
                self.log_test("DNA Matching", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("DNA Matching", False, f"Error: {str(e)}")
    
    def test_name_analysis(self):
        """Test name analysis endpoint"""
        test_data = {
            "names": ["Rajesh Sharma", "Priya Patel", "Amit Singh", "Sunita Devi"],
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
                    self.log_test("Name Analysis", True, 
                                f"Analyzed {len(analyses)} names")
                    
                    # Check if analysis contains expected fields
                    if analyses and 'origin' in analyses[0]:
                        self.log_test("Name Analysis - Structure", True, 
                                    "Analysis contains origin data")
                    else:
                        self.log_test("Name Analysis - Structure", False, 
                                    "Missing expected analysis fields")
                else:
                    self.log_test("Name Analysis", False, f"Invalid response: {data}")
            else:
                self.log_test("Name Analysis", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Name Analysis", False, f"Error: {str(e)}")
    
    def test_location_analysis(self):
        """Test location analysis endpoint"""
        test_data = {
            "locations": ["Mumbai", "Delhi", "Chennai", "Kolkata", "Bangalore"],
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
                    self.log_test("Location Analysis", True, 
                                f"Analyzed {len(test_data['locations'])} locations")
                    
                    # Check for migration patterns
                    if 'migration_patterns' in analysis:
                        patterns = analysis['migration_patterns']
                        self.log_test("Migration Patterns", True, 
                                    f"Found {len(patterns)} migration patterns")
                    else:
                        self.log_test("Migration Patterns", False, 
                                    "No migration patterns in response")
                else:
                    self.log_test("Location Analysis", False, f"Invalid response: {data}")
            else:
                self.log_test("Location Analysis", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Location Analysis", False, f"Error: {str(e)}")
    
    def test_relationship_recommendations(self):
        """Test relationship recommendation endpoint"""
        test_data = {
            "person_data": {
                "name": "Rajesh Kumar Sharma",
                "birth_date": "1978-08-15",
                "locations": ["Delhi", "Mumbai"],
                "occupation": "Teacher"
            },
            "family_tree_data": {
                "persons": [
                    {"id": 1, "name": "Ram Sharma", "birth_date": "1950-01-01"},
                    {"id": 2, "name": "Sita Sharma", "birth_date": "1955-05-15"},
                    {"id": 3, "name": "Amit Sharma", "birth_date": "1980-03-10"}
                ],
                "relationships": [
                    {"person1_id": 1, "person2_id": 2, "relationship_type": "spouse"}
                ]
            },
            "dna_data": {
                "dna_sequence": "ATCGATCGATCG" * 50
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
                    self.log_test("Relationship Recommendations", True, 
                                f"Generated {len(recommendations)} recommendations")
                    
                    # Check recommendation structure
                    if recommendations and 'confidence' in recommendations[0]:
                        self.log_test("Recommendation Structure", True, 
                                    "Recommendations contain confidence scores")
                    else:
                        self.log_test("Recommendation Structure", False, 
                                    "Missing confidence scores in recommendations")
                else:
                    self.log_test("Relationship Recommendations", False, f"Invalid response: {data}")
            else:
                self.log_test("Relationship Recommendations", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Relationship Recommendations", False, f"Error: {str(e)}")
    
    def test_ocr_endpoint(self):
        """Test OCR endpoint (without actual image upload for now)"""
        # Test with invalid data to check error handling
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/ocr/extract-text",
                files={},  # Empty files
                timeout=30
            )
            
            if response.status_code == 400:
                self.log_test("OCR Error Handling", True, 
                            "Correctly rejected request without image")
            else:
                self.log_test("OCR Error Handling", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("OCR Error Handling", False, f"Error: {str(e)}")
    
    def test_edge_cases(self):
        """Test edge cases and error conditions"""
        print("\n🔍 Testing Edge Cases and Error Conditions")
        print("=" * 50)
        
        # Test empty data
        self.test_empty_data()
        
        # Test invalid data types
        self.test_invalid_data_types()
        
        # Test large datasets
        self.test_large_datasets()
        
        # Test malformed requests
        self.test_malformed_requests()
    
    def test_empty_data(self):
        """Test endpoints with empty data"""
        endpoints = [
            "/api/ml/ancestry/predict",
            "/api/ml/dna/analyze",
            "/api/ml/nlp/process-document",
            "/api/ml/names/analyze",
            "/api/ml/locations/analyze"
        ]
        
        for endpoint in endpoints:
            try:
                response = requests.post(
                    f"{self.base_url}{endpoint}",
                    json={},
                    timeout=10
                )
                
                if response.status_code == 400:
                    self.log_test(f"Empty Data - {endpoint.split('/')[-1]}", True, 
                                "Correctly rejected empty data")
                else:
                    self.log_test(f"Empty Data - {endpoint.split('/')[-1]}", False, 
                                f"Expected 400, got {response.status_code}")
            except Exception as e:
                self.log_test(f"Empty Data - {endpoint.split('/')[-1]}", False, f"Error: {str(e)}")
    
    def test_invalid_data_types(self):
        """Test with invalid data types"""
        # Test ancestry prediction with wrong data types
        invalid_data = {
            "dna_markers": "not_a_list",  # Should be list
            "names": 123,  # Should be list
            "locations": {"invalid": "dict"}  # Should be list
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/ancestry/predict",
                json=invalid_data,
                timeout=10
            )
            
            if response.status_code in [400, 500]:
                self.log_test("Invalid Data Types", True, 
                            "Correctly handled invalid data types")
            else:
                self.log_test("Invalid Data Types", False, 
                            f"Unexpected response: {response.status_code}")
        except Exception as e:
            self.log_test("Invalid Data Types", False, f"Error: {str(e)}")
    
    def test_large_datasets(self):
        """Test with large datasets"""
        # Test with large DNA sequence
        large_dna_data = {
            "dna_sequence": "ATCGATCGATCG" * 1000,  # Large sequence
            "analysis_type": "ethnicity"
        }
        
        try:
            start_time = time.time()
            response = requests.post(
                f"{self.base_url}/api/ml/dna/analyze",
                json=large_dna_data,
                timeout=60  # Longer timeout for large data
            )
            processing_time = time.time() - start_time
            
            if response.status_code == 200:
                self.log_test("Large Dataset Processing", True, 
                            f"Processed large DNA sequence in {processing_time:.2f}s")
            else:
                self.log_test("Large Dataset Processing", False, 
                            f"Failed with status {response.status_code}")
        except Exception as e:
            self.log_test("Large Dataset Processing", False, f"Error: {str(e)}")
    
    def test_malformed_requests(self):
        """Test malformed requests"""
        # Test with invalid JSON
        try:
            response = requests.post(
                f"{self.base_url}/api/ml/ancestry/predict",
                data="invalid json",
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            if response.status_code == 400:
                self.log_test("Malformed JSON", True, 
                            "Correctly rejected malformed JSON")
            else:
                self.log_test("Malformed JSON", False, 
                            f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_test("Malformed JSON", False, f"Error: {str(e)}")
    
    def test_performance(self):
        """Test performance under load"""
        print("\n⚡ Testing Performance")
        print("=" * 50)
        
        # Test concurrent requests
        self.test_concurrent_requests()
        
        # Test response times
        self.test_response_times()
    
    def test_concurrent_requests(self):
        """Test concurrent requests"""
        import threading
        import queue
        
        def make_request(result_queue):
            try:
                response = requests.get(f"{self.base_url}/", timeout=10)
                result_queue.put(response.status_code == 200)
            except:
                result_queue.put(False)
        
        # Create 5 concurrent requests
        threads = []
        result_queue = queue.Queue()
        
        start_time = time.time()
        for _ in range(5):
            thread = threading.Thread(target=make_request, args=(result_queue,))
            threads.append(thread)
            thread.start()
        
        # Wait for all threads
        for thread in threads:
            thread.join()
        
        total_time = time.time() - start_time
        
        # Check results
        successful_requests = 0
        while not result_queue.empty():
            if result_queue.get():
                successful_requests += 1
        
        if successful_requests == 5:
            self.log_test("Concurrent Requests", True, 
                        f"Handled 5 concurrent requests in {total_time:.2f}s")
        else:
            self.log_test("Concurrent Requests", False, 
                        f"Only {successful_requests}/5 requests succeeded")
    
    def test_response_times(self):
        """Test response times for different endpoints"""
        endpoints = [
            ("/", None),
            ("/api/ml/ancestry/predict", {
                "dna_markers": ["R1a1a"],
                "names": ["Test Name"],
                "locations": ["Delhi"]
            }),
            ("/api/ml/dna/analyze", {
                "dna_sequence": "ATCGATCG" * 50,
                "analysis_type": "ethnicity"
            })
        ]
        
        for endpoint, data in endpoints:
            try:
                start_time = time.time()
                if data:
                    response = requests.post(f"{self.base_url}{endpoint}", json=data, timeout=30)
                else:
                    response = requests.get(f"{self.base_url}{endpoint}", timeout=30)
                response_time = time.time() - start_time
                
                if response.status_code == 200 and response_time < 10:  # Under 10 seconds
                    self.log_test(f"Response Time - {endpoint.split('/')[-1] or 'health'}", True, 
                                f"Responded in {response_time:.2f}s")
                else:
                    self.log_test(f"Response Time - {endpoint.split('/')[-1] or 'health'}", False, 
                                f"Slow response: {response_time:.2f}s or error {response.status_code}")
            except Exception as e:
                self.log_test(f"Response Time - {endpoint.split('/')[-1] or 'health'}", False, f"Error: {str(e)}")
    
    def run_comprehensive_tests(self):
        """Run all comprehensive tests"""
        print("🚀 Starting Comprehensive ML Services Test Suite")
        print("=" * 60)
        
        # Test all remaining endpoints
        self.test_all_remaining_endpoints()
        
        # Test edge cases
        self.test_edge_cases()
        
        # Test performance
        self.test_performance()
        
        # Print final summary
        self.print_summary()
    
    def print_summary(self):
        """Print comprehensive test summary"""
        print("\n" + "=" * 60)
        print("📊 COMPREHENSIVE TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.passed_tests}")
        print(f"❌ Failed: {self.failed_tests}")
        total_tests = self.passed_tests + self.failed_tests
        if total_tests > 0:
            success_rate = (self.passed_tests / total_tests) * 100
            print(f"📈 Success Rate: {success_rate:.1f}%")
        
        # Categorize results
        endpoint_tests = [r for r in self.test_results if 'endpoint' in r['test_name'].lower() or any(x in r['test_name'].lower() for x in ['dna', 'ancestry', 'nlp', 'name', 'location', 'relationship', 'ocr'])]
        edge_case_tests = [r for r in self.test_results if any(x in r['test_name'].lower() for x in ['empty', 'invalid', 'large', 'malformed'])]
        performance_tests = [r for r in self.test_results if any(x in r['test_name'].lower() for x in ['concurrent', 'response', 'performance'])]
        
        print(f"\n📋 Test Categories:")
        print(f"   🔗 Endpoint Tests: {len([r for r in endpoint_tests if r['success']])}/{len(endpoint_tests)} passed")
        print(f"   🔍 Edge Case Tests: {len([r for r in edge_case_tests if r['success']])}/{len(edge_case_tests)} passed")
        print(f"   ⚡ Performance Tests: {len([r for r in performance_tests if r['success']])}/{len(performance_tests)} passed")
        
        return success_rate >= 80  # 80% success rate threshold

def main():
    """Run comprehensive tests"""
    tester = ComprehensiveMLTester()
    success = tester.run_comprehensive_tests()
    
    # Save detailed results
    with open('comprehensive_test_results.json', 'w') as f:
        json.dump(tester.test_results, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: comprehensive_test_results.json")
    return success

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
