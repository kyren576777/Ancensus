"""
Quick test of ML service endpoints
"""

import requests
import json

def test_endpoint(url, data=None):
    """Test a single endpoint"""
    try:
        if data:
            response = requests.post(url, json=data, timeout=10)
        else:
            response = requests.get(url, timeout=10)
        
        print(f"✅ {url} - Status: {response.status_code}")
        if response.status_code == 200:
            result = response.json()
            if 'success' in result and result['success']:
                print(f"   ✅ Success: {result.get('message', 'OK')}")
            else:
                print(f"   📊 Response: {json.dumps(result, indent=2)[:200]}...")
        else:
            print(f"   ❌ Error: {response.text[:100]}")
        return response.status_code == 200
    except Exception as e:
        print(f"❌ {url} - Error: {str(e)}")
        return False

def main():
    """Test key ML endpoints"""
    base_url = "http://localhost:5000"
    
    print("🧪 Quick ML Service Test")
    print("=" * 40)
    
    # Test health check
    test_endpoint(f"{base_url}/")
    
    # Test ancestry prediction
    ancestry_data = {
        "dna_markers": ["R1a1a", "J2a"],
        "names": ["Rajesh Sharma"],
        "locations": ["Delhi"]
    }
    test_endpoint(f"{base_url}/api/ml/ancestry/predict", ancestry_data)
    
    # Test DNA analysis
    dna_data = {
        "dna_sequence": "ATCGATCGATCG" * 50,
        "analysis_type": "ethnicity"
    }
    test_endpoint(f"{base_url}/api/ml/dna/analyze", dna_data)
    
    # Test NLP processing
    nlp_data = {
        "text": "Name: Rajesh Kumar, Age: 45, Place: Delhi",
        "language": "english",
        "document_type": "census"
    }
    test_endpoint(f"{base_url}/api/ml/nlp/process-document", nlp_data)
    
    print("\n✅ Quick test completed!")

if __name__ == "__main__":
    main()
