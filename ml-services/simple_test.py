"""
Simple test to check ML service functionality without heavy dependencies
"""

import sys
import os

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def test_imports():
    """Test if all modules can be imported"""
    print("Testing module imports...")
    
    try:
        from utils.config import Config
        print("✅ Config module imported successfully")
    except Exception as e:
        print(f"❌ Config import failed: {e}")
    
    try:
        from utils.logger import setup_logger
        print("✅ Logger module imported successfully")
    except Exception as e:
        print(f"❌ Logger import failed: {e}")
    
    try:
        from services.ancestry_predictor import AncestryPredictor
        print("✅ Ancestry Predictor imported successfully")
    except Exception as e:
        print(f"❌ Ancestry Predictor import failed: {e}")
    
    try:
        from services.dna_analyzer import DNAAnalyzer
        print("✅ DNA Analyzer imported successfully")
    except Exception as e:
        print(f"❌ DNA Analyzer import failed: {e}")
    
    try:
        from services.nlp_processor import NLPProcessor
        print("✅ NLP Processor imported successfully")
    except Exception as e:
        print(f"❌ NLP Processor import failed: {e}")
    
    try:
        from services.ocr_processor import OCRProcessor
        print("✅ OCR Processor imported successfully")
    except Exception as e:
        print(f"❌ OCR Processor import failed: {e}")
    
    try:
        from services.relationship_recommender import RelationshipRecommender
        print("✅ Relationship Recommender imported successfully")
    except Exception as e:
        print(f"❌ Relationship Recommender import failed: {e}")

def test_basic_functionality():
    """Test basic functionality without ML dependencies"""
    print("\nTesting basic functionality...")
    
    try:
        from services.ancestry_predictor import AncestryPredictor
        predictor = AncestryPredictor()
        print("✅ Ancestry Predictor instantiated")
        
        # Test basic prediction logic without ML models
        test_result = predictor._analyze_name_origin("Rajesh Sharma")
        if isinstance(test_result, dict):
            print("✅ Name origin analysis working")
        else:
            print("❌ Name origin analysis failed")
            
    except Exception as e:
        print(f"❌ Ancestry Predictor test failed: {e}")
    
    try:
        from services.dna_analyzer import DNAAnalyzer
        analyzer = DNAAnalyzer()
        print("✅ DNA Analyzer instantiated")
        
        # Test basic DNA encoding
        test_sequence = "ATCGATCGATCG"
        encoded = analyzer._encode_dna_sequence(test_sequence)
        if len(encoded) > 0:
            print("✅ DNA sequence encoding working")
        else:
            print("❌ DNA sequence encoding failed")
            
    except Exception as e:
        print(f"❌ DNA Analyzer test failed: {e}")
    
    try:
        from services.nlp_processor import NLPProcessor
        processor = NLPProcessor()
        print("✅ NLP Processor instantiated")
        
        # Test basic text processing
        test_text = "Name: Rajesh Sharma, Age: 45"
        cleaned = processor._preprocess_text(test_text)
        if len(cleaned) > 0:
            print("✅ Text preprocessing working")
        else:
            print("❌ Text preprocessing failed")
            
    except Exception as e:
        print(f"❌ NLP Processor test failed: {e}")

def test_configuration():
    """Test configuration management"""
    print("\nTesting configuration...")
    
    try:
        from utils.config import Config
        config = Config()
        
        # Test basic config access
        service_name = config.get('SERVICE_NAME')
        if service_name:
            print(f"✅ Configuration working - Service: {service_name}")
        else:
            print("❌ Configuration failed")
            
        # Test validation
        is_valid = config.validate_config()
        if is_valid:
            print("✅ Configuration validation passed")
        else:
            print("❌ Configuration validation failed")
            
    except Exception as e:
        print(f"❌ Configuration test failed: {e}")

def main():
    """Run all tests"""
    print("🧪 Ancensus ML Services - Simple Test Suite")
    print("=" * 50)
    
    test_imports()
    test_basic_functionality()
    test_configuration()
    
    print("\n" + "=" * 50)
    print("✅ Simple tests completed!")
    print("Note: Full ML functionality requires service to be running")

if __name__ == "__main__":
    main()
