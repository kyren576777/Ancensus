"""
Configuration management for ML services
"""

import os
from typing import Dict, Any
import logging

logger = logging.getLogger(__name__)

class Config:
    """
    Configuration manager for ML services
    """
    
    def __init__(self):
        self.config = self._load_config()
    
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from environment variables"""
        return {
            # Service configuration
            'SERVICE_NAME': os.getenv('SERVICE_NAME', 'ancensus-ml-services'),
            'SERVICE_VERSION': os.getenv('SERVICE_VERSION', '1.0.0'),
            'SERVICE_PORT': int(os.getenv('ML_SERVICE_PORT', 5000)),
            'DEBUG': os.getenv('FLASK_ENV', 'production') == 'development',
            
            # Database configuration
            'DATABASE_URL': os.getenv('DATABASE_URL', 'postgresql://localhost:5432/ancensus'),
            'REDIS_URL': os.getenv('REDIS_URL', 'redis://localhost:6379'),
            'MONGODB_URL': os.getenv('MONGODB_URL', 'mongodb://localhost:27017/ancensus'),
            
            # ML Model configuration
            'MODEL_PATH': os.getenv('MODEL_PATH', './models'),
            'MODEL_CACHE_SIZE': int(os.getenv('MODEL_CACHE_SIZE', 100)),
            'MODEL_TIMEOUT': int(os.getenv('MODEL_TIMEOUT', 30)),
            
            # OCR configuration
            'TESSERACT_PATH': os.getenv('TESSERACT_PATH', '/usr/bin/tesseract'),
            'OCR_LANGUAGES': os.getenv('OCR_LANGUAGES', 'eng+hin+ben+tam+tel+guj+mar'),
            'OCR_CONFIDENCE_THRESHOLD': float(os.getenv('OCR_CONFIDENCE_THRESHOLD', 0.5)),
            
            # NLP configuration
            'SPACY_MODEL': os.getenv('SPACY_MODEL', 'en_core_web_sm'),
            'TRANSFORMERS_CACHE': os.getenv('TRANSFORMERS_CACHE', './cache/transformers'),
            'NLP_BATCH_SIZE': int(os.getenv('NLP_BATCH_SIZE', 32)),
            
            # DNA Analysis configuration
            'DNA_SIMILARITY_THRESHOLD': float(os.getenv('DNA_SIMILARITY_THRESHOLD', 0.1)),
            'DNA_MATCH_LIMIT': int(os.getenv('DNA_MATCH_LIMIT', 100)),
            
            # Ancestry Prediction configuration
            'ANCESTRY_CONFIDENCE_THRESHOLD': float(os.getenv('ANCESTRY_CONFIDENCE_THRESHOLD', 0.6)),
            'ANCESTRY_REGIONS': os.getenv('ANCESTRY_REGIONS', 'North_Indian,South_Indian,East_Indian,West_Indian,Northeast_Indian').split(','),
            
            # API configuration
            'API_RATE_LIMIT': int(os.getenv('API_RATE_LIMIT', 100)),
            'API_TIMEOUT': int(os.getenv('API_TIMEOUT', 60)),
            'MAX_FILE_SIZE': int(os.getenv('MAX_FILE_SIZE', 10 * 1024 * 1024)),  # 10MB
            
            # Logging configuration
            'LOG_LEVEL': os.getenv('LOG_LEVEL', 'INFO'),
            'LOG_FORMAT': os.getenv('LOG_FORMAT', '%(asctime)s - %(name)s - %(levelname)s - %(message)s'),
            'LOG_FILE': os.getenv('LOG_FILE', './logs/ml-service.log'),
            
            # Security configuration
            'SECRET_KEY': os.getenv('SECRET_KEY', 'your-secret-key-change-in-production'),
            'JWT_SECRET': os.getenv('JWT_SECRET', 'your-jwt-secret'),
            'CORS_ORIGINS': os.getenv('CORS_ORIGINS', '*').split(','),
            
            # External services
            'BACKEND_API_URL': os.getenv('BACKEND_API_URL', 'http://localhost:3000'),
            'GOVERNMENT_API_KEY': os.getenv('GOVERNMENT_API_KEY', ''),
            'DNA_LAB_API_KEY': os.getenv('DNA_LAB_API_KEY', ''),
            
            # Performance configuration
            'WORKER_PROCESSES': int(os.getenv('WORKER_PROCESSES', 4)),
            'WORKER_THREADS': int(os.getenv('WORKER_THREADS', 2)),
            'MEMORY_LIMIT': os.getenv('MEMORY_LIMIT', '2G'),
            
            # Feature flags
            'ENABLE_DNA_ANALYSIS': os.getenv('ENABLE_DNA_ANALYSIS', 'true').lower() == 'true',
            'ENABLE_OCR': os.getenv('ENABLE_OCR', 'true').lower() == 'true',
            'ENABLE_NLP': os.getenv('ENABLE_NLP', 'true').lower() == 'true',
            'ENABLE_ANCESTRY_PREDICTION': os.getenv('ENABLE_ANCESTRY_PREDICTION', 'true').lower() == 'true',
            'ENABLE_RELATIONSHIP_RECOMMENDATION': os.getenv('ENABLE_RELATIONSHIP_RECOMMENDATION', 'true').lower() == 'true',
            
            # Monitoring and metrics
            'ENABLE_METRICS': os.getenv('ENABLE_METRICS', 'true').lower() == 'true',
            'METRICS_PORT': int(os.getenv('METRICS_PORT', 9090)),
            'HEALTH_CHECK_INTERVAL': int(os.getenv('HEALTH_CHECK_INTERVAL', 30)),
        }
    
    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value"""
        return self.config.get(key, default)
    
    def set(self, key: str, value: Any) -> None:
        """Set configuration value"""
        self.config[key] = value
    
    def update(self, config_dict: Dict[str, Any]) -> None:
        """Update configuration with dictionary"""
        self.config.update(config_dict)
    
    def validate_config(self) -> bool:
        """Validate configuration"""
        required_keys = [
            'SERVICE_NAME',
            'SERVICE_PORT',
            'DATABASE_URL'
        ]
        
        missing_keys = []
        for key in required_keys:
            if key not in self.config or self.config[key] is None:
                missing_keys.append(key)
        
        if missing_keys:
            logger.error(f"Missing required configuration keys: {missing_keys}")
            return False
        
        # Validate port ranges
        if not (1 <= self.config['SERVICE_PORT'] <= 65535):
            logger.error(f"Invalid service port: {self.config['SERVICE_PORT']}")
            return False
        
        # Validate file size limits
        if self.config['MAX_FILE_SIZE'] <= 0:
            logger.error(f"Invalid max file size: {self.config['MAX_FILE_SIZE']}")
            return False
        
        # Validate thresholds
        if not (0.0 <= self.config['OCR_CONFIDENCE_THRESHOLD'] <= 1.0):
            logger.error(f"Invalid OCR confidence threshold: {self.config['OCR_CONFIDENCE_THRESHOLD']}")
            return False
        
        if not (0.0 <= self.config['DNA_SIMILARITY_THRESHOLD'] <= 1.0):
            logger.error(f"Invalid DNA similarity threshold: {self.config['DNA_SIMILARITY_THRESHOLD']}")
            return False
        
        if not (0.0 <= self.config['ANCESTRY_CONFIDENCE_THRESHOLD'] <= 1.0):
            logger.error(f"Invalid ancestry confidence threshold: {self.config['ANCESTRY_CONFIDENCE_THRESHOLD']}")
            return False
        
        logger.info("Configuration validation passed")
        return True
    
    def get_model_config(self) -> Dict[str, Any]:
        """Get model-specific configuration"""
        return {
            'model_path': self.config['MODEL_PATH'],
            'cache_size': self.config['MODEL_CACHE_SIZE'],
            'timeout': self.config['MODEL_TIMEOUT'],
            'batch_size': self.config['NLP_BATCH_SIZE']
        }
    
    def get_ocr_config(self) -> Dict[str, Any]:
        """Get OCR-specific configuration"""
        return {
            'tesseract_path': self.config['TESSERACT_PATH'],
            'languages': self.config['OCR_LANGUAGES'],
            'confidence_threshold': self.config['OCR_CONFIDENCE_THRESHOLD'],
            'enabled': self.config['ENABLE_OCR']
        }
    
    def get_dna_config(self) -> Dict[str, Any]:
        """Get DNA analysis configuration"""
        return {
            'similarity_threshold': self.config['DNA_SIMILARITY_THRESHOLD'],
            'match_limit': self.config['DNA_MATCH_LIMIT'],
            'enabled': self.config['ENABLE_DNA_ANALYSIS']
        }
    
    def get_ancestry_config(self) -> Dict[str, Any]:
        """Get ancestry prediction configuration"""
        return {
            'confidence_threshold': self.config['ANCESTRY_CONFIDENCE_THRESHOLD'],
            'regions': self.config['ANCESTRY_REGIONS'],
            'enabled': self.config['ENABLE_ANCESTRY_PREDICTION']
        }
    
    def get_api_config(self) -> Dict[str, Any]:
        """Get API configuration"""
        return {
            'rate_limit': self.config['API_RATE_LIMIT'],
            'timeout': self.config['API_TIMEOUT'],
            'max_file_size': self.config['MAX_FILE_SIZE'],
            'cors_origins': self.config['CORS_ORIGINS']
        }
    
    def get_logging_config(self) -> Dict[str, Any]:
        """Get logging configuration"""
        return {
            'level': self.config['LOG_LEVEL'],
            'format': self.config['LOG_FORMAT'],
            'file': self.config['LOG_FILE']
        }
    
    def get_database_config(self) -> Dict[str, Any]:
        """Get database configuration"""
        return {
            'database_url': self.config['DATABASE_URL'],
            'redis_url': self.config['REDIS_URL'],
            'mongodb_url': self.config['MONGODB_URL']
        }
    
    def is_development(self) -> bool:
        """Check if running in development mode"""
        return self.config['DEBUG']
    
    def is_production(self) -> bool:
        """Check if running in production mode"""
        return not self.config['DEBUG']
    
    def get_feature_flags(self) -> Dict[str, bool]:
        """Get all feature flags"""
        return {
            'dna_analysis': self.config['ENABLE_DNA_ANALYSIS'],
            'ocr': self.config['ENABLE_OCR'],
            'nlp': self.config['ENABLE_NLP'],
            'ancestry_prediction': self.config['ENABLE_ANCESTRY_PREDICTION'],
            'relationship_recommendation': self.config['ENABLE_RELATIONSHIP_RECOMMENDATION'],
            'metrics': self.config['ENABLE_METRICS']
        }
    
    def __str__(self) -> str:
        """String representation of configuration"""
        # Don't expose sensitive information
        safe_config = {k: v for k, v in self.config.items() 
                      if 'SECRET' not in k and 'KEY' not in k and 'PASSWORD' not in k}
        return f"Config({safe_config})"
    
    def __repr__(self) -> str:
        """Representation of configuration"""
        return self.__str__()

# Global configuration instance
config = Config()
