"""
Logging utilities for ML services
"""

import logging
import logging.handlers
import os
from datetime import datetime
from typing import Optional
import sys

def setup_logger(name: str, 
                log_file: Optional[str] = None,
                log_level: str = 'INFO',
                log_format: Optional[str] = None) -> logging.Logger:
    """
    Set up a logger with file and console handlers
    
    Args:
        name: Logger name
        log_file: Path to log file (optional)
        log_level: Logging level
        log_format: Log format string
    
    Returns:
        Configured logger instance
    """
    
    # Create logger
    logger = logging.getLogger(name)
    logger.setLevel(getattr(logging, log_level.upper()))
    
    # Prevent duplicate handlers
    if logger.handlers:
        return logger
    
    # Default format
    if log_format is None:
        log_format = '%(asctime)s - %(name)s - %(levelname)s - %(funcName)s:%(lineno)d - %(message)s'
    
    formatter = logging.Formatter(log_format)
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.DEBUG)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # File handler (if specified)
    if log_file:
        # Create log directory if it doesn't exist
        log_dir = os.path.dirname(log_file)
        if log_dir and not os.path.exists(log_dir):
            os.makedirs(log_dir)
        
        # Rotating file handler
        file_handler = logging.handlers.RotatingFileHandler(
            log_file,
            maxBytes=10*1024*1024,  # 10MB
            backupCount=5
        )
        file_handler.setLevel(getattr(logging, log_level.upper()))
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    
    return logger

def get_logger(name: str) -> logging.Logger:
    """
    Get or create a logger with default configuration
    
    Args:
        name: Logger name
    
    Returns:
        Logger instance
    """
    return logging.getLogger(name)

class MLServiceLogger:
    """
    Specialized logger for ML services with additional context
    """
    
    def __init__(self, service_name: str, log_file: Optional[str] = None):
        self.service_name = service_name
        self.logger = setup_logger(
            name=service_name,
            log_file=log_file,
            log_level=os.getenv('LOG_LEVEL', 'INFO')
        )
    
    def log_request(self, endpoint: str, method: str, user_id: Optional[str] = None):
        """Log API request"""
        context = {
            'endpoint': endpoint,
            'method': method,
            'user_id': user_id,
            'timestamp': datetime.utcnow().isoformat()
        }
        self.logger.info(f"API Request: {context}")
    
    def log_response(self, endpoint: str, status_code: int, 
                    processing_time: float, error: Optional[str] = None):
        """Log API response"""
        context = {
            'endpoint': endpoint,
            'status_code': status_code,
            'processing_time_ms': round(processing_time * 1000, 2),
            'error': error,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if status_code >= 400:
            self.logger.error(f"API Error Response: {context}")
        else:
            self.logger.info(f"API Response: {context}")
    
    def log_model_operation(self, model_name: str, operation: str, 
                           duration: float, success: bool, 
                           input_size: Optional[int] = None,
                           output_size: Optional[int] = None):
        """Log ML model operations"""
        context = {
            'model_name': model_name,
            'operation': operation,
            'duration_ms': round(duration * 1000, 2),
            'success': success,
            'input_size': input_size,
            'output_size': output_size,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if success:
            self.logger.info(f"Model Operation: {context}")
        else:
            self.logger.error(f"Model Operation Failed: {context}")
    
    def log_data_processing(self, data_type: str, operation: str,
                           records_processed: int, duration: float,
                           success: bool, error: Optional[str] = None):
        """Log data processing operations"""
        context = {
            'data_type': data_type,
            'operation': operation,
            'records_processed': records_processed,
            'duration_ms': round(duration * 1000, 2),
            'success': success,
            'error': error,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if success:
            self.logger.info(f"Data Processing: {context}")
        else:
            self.logger.error(f"Data Processing Failed: {context}")
    
    def log_performance_metrics(self, metrics: dict):
        """Log performance metrics"""
        context = {
            'metrics': metrics,
            'timestamp': datetime.utcnow().isoformat()
        }
        self.logger.info(f"Performance Metrics: {context}")
    
    def log_security_event(self, event_type: str, details: dict, 
                          severity: str = 'INFO'):
        """Log security-related events"""
        context = {
            'event_type': event_type,
            'details': details,
            'severity': severity,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if severity.upper() in ['ERROR', 'CRITICAL']:
            self.logger.error(f"Security Event: {context}")
        elif severity.upper() == 'WARNING':
            self.logger.warning(f"Security Event: {context}")
        else:
            self.logger.info(f"Security Event: {context}")
    
    def log_system_health(self, component: str, status: str, 
                         metrics: Optional[dict] = None):
        """Log system health information"""
        context = {
            'component': component,
            'status': status,
            'metrics': metrics or {},
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if status.lower() in ['error', 'critical', 'down']:
            self.logger.error(f"System Health: {context}")
        elif status.lower() in ['warning', 'degraded']:
            self.logger.warning(f"System Health: {context}")
        else:
            self.logger.info(f"System Health: {context}")
    
    def debug(self, message: str, **kwargs):
        """Debug level logging with context"""
        self.logger.debug(f"{message} | Context: {kwargs}")
    
    def info(self, message: str, **kwargs):
        """Info level logging with context"""
        self.logger.info(f"{message} | Context: {kwargs}")
    
    def warning(self, message: str, **kwargs):
        """Warning level logging with context"""
        self.logger.warning(f"{message} | Context: {kwargs}")
    
    def error(self, message: str, **kwargs):
        """Error level logging with context"""
        self.logger.error(f"{message} | Context: {kwargs}")
    
    def critical(self, message: str, **kwargs):
        """Critical level logging with context"""
        self.logger.critical(f"{message} | Context: {kwargs}")

class StructuredLogger:
    """
    Structured logging for better log analysis and monitoring
    """
    
    def __init__(self, service_name: str):
        self.service_name = service_name
        self.logger = setup_logger(service_name)
    
    def log_structured(self, level: str, event: str, **kwargs):
        """Log structured data"""
        log_entry = {
            'service': self.service_name,
            'event': event,
            'timestamp': datetime.utcnow().isoformat(),
            **kwargs
        }
        
        # Convert to JSON-like string for better parsing
        log_message = f"STRUCTURED_LOG: {log_entry}"
        
        log_level = getattr(self.logger, level.lower())
        log_level(log_message)
    
    def log_ancestry_prediction(self, user_id: str, prediction_result: dict, 
                               processing_time: float):
        """Log ancestry prediction events"""
        self.log_structured(
            'info',
            'ancestry_prediction',
            user_id=user_id,
            confidence=prediction_result.get('confidence', 0),
            primary_ancestry=prediction_result.get('primary_ancestry'),
            processing_time_ms=round(processing_time * 1000, 2),
            data_sources_used=len(prediction_result.get('individual_predictions', {}))
        )
    
    def log_dna_analysis(self, user_id: str, analysis_type: str, 
                        result: dict, processing_time: float):
        """Log DNA analysis events"""
        self.log_structured(
            'info',
            'dna_analysis',
            user_id=user_id,
            analysis_type=analysis_type,
            sequence_length=result.get('sequence_length', 0),
            quality_score=result.get('quality_score', 0),
            processing_time_ms=round(processing_time * 1000, 2)
        )
    
    def log_ocr_processing(self, user_id: str, document_type: str,
                          result: dict, processing_time: float):
        """Log OCR processing events"""
        self.log_structured(
            'info',
            'ocr_processing',
            user_id=user_id,
            document_type=document_type,
            confidence=result.get('confidence', 0),
            text_length=len(result.get('text', '')),
            entities_found=len(result.get('entities', [])),
            processing_time_ms=round(processing_time * 1000, 2)
        )
    
    def log_nlp_processing(self, user_id: str, text_length: int,
                          entities_found: int, processing_time: float):
        """Log NLP processing events"""
        self.log_structured(
            'info',
            'nlp_processing',
            user_id=user_id,
            text_length=text_length,
            entities_found=entities_found,
            processing_time_ms=round(processing_time * 1000, 2)
        )
    
    def log_relationship_recommendation(self, user_id: str, 
                                      recommendations_count: int,
                                      processing_time: float):
        """Log relationship recommendation events"""
        self.log_structured(
            'info',
            'relationship_recommendation',
            user_id=user_id,
            recommendations_count=recommendations_count,
            processing_time_ms=round(processing_time * 1000, 2)
        )
    
    def log_error(self, error_type: str, error_message: str, 
                 user_id: Optional[str] = None, **kwargs):
        """Log error events"""
        self.log_structured(
            'error',
            'error_occurred',
            error_type=error_type,
            error_message=error_message,
            user_id=user_id,
            **kwargs
        )

# Global logger instances
ml_service_logger = MLServiceLogger('ancensus-ml-services')
structured_logger = StructuredLogger('ancensus-ml-services')

# Convenience functions
def log_request(endpoint: str, method: str, user_id: Optional[str] = None):
    """Log API request"""
    ml_service_logger.log_request(endpoint, method, user_id)

def log_response(endpoint: str, status_code: int, processing_time: float, 
                error: Optional[str] = None):
    """Log API response"""
    ml_service_logger.log_response(endpoint, status_code, processing_time, error)

def log_model_operation(model_name: str, operation: str, duration: float, 
                       success: bool, **kwargs):
    """Log ML model operations"""
    ml_service_logger.log_model_operation(model_name, operation, duration, success, **kwargs)

def log_error(message: str, **kwargs):
    """Log error with context"""
    ml_service_logger.error(message, **kwargs)

def log_info(message: str, **kwargs):
    """Log info with context"""
    ml_service_logger.info(message, **kwargs)

def log_warning(message: str, **kwargs):
    """Log warning with context"""
    ml_service_logger.warning(message, **kwargs)
